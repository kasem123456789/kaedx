/*
 * ESP32 Pet Feeder - Main Controller
 * 
 * Hardware:
 * - ESP32 Dev Module
 * - Servo Motor (pin 18) สำหรับบังคับให้อาหาร
 * - HC-SR04 Ultrasonic Sensor (อาหาร) - Trig: 25, Echo: 26
 * - HC-SR04 Ultrasonic Sensor (น้ำ)   - Trig: 27, Echo: 14
 * - DHT22 (Temperature/Humidity)       - pin 4
 * 
 * ติดตั้ง Libraries:
 * - ArduinoJson
 * - ESP32Servo
 * - DHT sensor library (Adafruit)
 */

#include <WiFi.h>
#include <WebServer.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>
#include <DHT.h>

// ===== CONFIG =====
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD  = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL     = "http://192.168.1.100:5000"; // IP ของ Backend Server

// ===== PINS =====
#define SERVO_PIN     18
#define TRIG_FOOD     25
#define ECHO_FOOD     26
#define TRIG_WATER    27
#define ECHO_WATER    14
#define DHT_PIN       4
#define DHT_TYPE      DHT22
#define LED_STATUS    2    // Built-in LED

// ===== SERVO CONFIG =====
#define SERVO_CLOSED  0    // องศาเปิด
#define SERVO_OPEN    90   // องศาปิด
#define FEED_DURATION 1000 // ms ที่ servo เปิด ต่อ 50g

// ===== OBJECTS =====
WebServer server(80);
Servo feedServo;
DHT dht(DHT_PIN, DHT_TYPE);

// ===== CONTAINER SIZES =====
const float FOOD_CONTAINER_CM = 20.0;  // ความสูงเต็มของถังอาหาร (cm)
const float WATER_CONTAINER_CM = 15.0; // ความสูงเต็มของถังน้ำ (cm)
const float MIN_DISTANCE = 3.0;        // ระยะต่ำสุด (sensor ไม่ตรวจต่ำกว่า 3cm)

// State
bool isFeeding = false;
unsigned long lastStatusReport = 0;
const unsigned long STATUS_INTERVAL = 30000; // ส่งสถานะทุก 30 วินาที

// ===== SENSOR FUNCTIONS =====
float measureDistance(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  
  long duration = pulseIn(echoPin, HIGH, 30000); // timeout 30ms
  if (duration == 0) return -1; // timeout
  return (duration * 0.034) / 2.0;
}

int calcLevelPercent(float distance, float containerCm) {
  if (distance < 0) return -1;
  float filled = containerCm - distance + MIN_DISTANCE;
  int pct = (int)((filled / containerCm) * 100);
  return constrain(pct, 0, 100);
}

// ===== FEED FUNCTION =====
void triggerFeed(int amount) {
  if (isFeeding) return;
  isFeeding = true;
  
  Serial.printf("🍽️ Feeding %dg\n", amount);
  digitalWrite(LED_STATUS, HIGH);
  
  // Calculate open time based on amount (50g = 1 second)
  int openMs = (amount / 50.0) * FEED_DURATION;
  openMs = constrain(openMs, 300, 5000);
  
  feedServo.write(SERVO_OPEN);
  delay(openMs);
  feedServo.write(SERVO_CLOSED);
  
  digitalWrite(LED_STATUS, LOW);
  isFeeding = false;
  Serial.println("✅ Feeding complete");
}

// ===== SEND STATUS TO SERVER =====
void sendStatusToServer() {
  if (WiFi.status() != WL_CONNECTED) return;
  
  float distFood  = measureDistance(TRIG_FOOD, ECHO_FOOD);
  float distWater = measureDistance(TRIG_WATER, ECHO_WATER);
  float temp      = dht.readTemperature();
  float hum       = dht.readHumidity();
  
  int foodLevel  = calcLevelPercent(distFood, FOOD_CONTAINER_CM);
  int waterLevel = calcLevelPercent(distWater, WATER_CONTAINER_CM);
  
  float foodKg  = (foodLevel / 100.0) * 1.0;   // สมมติว่าถังเต็ม = 1 กก.
  int waterMl   = (waterLevel / 100.0) * 500;   // สมมติว่าถังเต็ม = 500 ml

  StaticJsonDocument<256> doc;
  doc["food_level"]  = foodLevel >= 0 ? foodLevel : 0;
  doc["water_level"] = waterLevel >= 0 ? waterLevel : 0;
  doc["food_kg"]     = foodKg;
  doc["water_ml"]    = waterMl;
  if (!isnan(temp)) doc["temperature"] = temp;
  if (!isnan(hum))  doc["humidity"]    = hum;

  String body;
  serializeJson(doc, body);
  
  HTTPClient http;
  http.begin(String(SERVER_URL) + "/api/status");
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(body);
  
  Serial.printf("📡 Status sent, code: %d\n", code);
  http.end();
}

// ===== HTTP HANDLERS =====
void handleFeed() {
  int amount = 50;
  if (server.hasArg("amount")) {
    amount = server.arg("amount").toInt();
  }
  
  StaticJsonDocument<128> res;
  if (isFeeding) {
    res["status"] = "busy";
    res["message"] = "Already feeding";
  } else {
    triggerFeed(amount);
    res["status"] = "ok";
    res["message"] = "Fed " + String(amount) + "g";
    res["amount"]  = amount;
  }
  
  String out;
  serializeJson(res, out);
  server.send(200, "application/json", out);
}

void handleStatus() {
  float distFood  = measureDistance(TRIG_FOOD, ECHO_FOOD);
  float distWater = measureDistance(TRIG_WATER, ECHO_WATER);
  float temp      = dht.readTemperature();
  float hum       = dht.readHumidity();

  StaticJsonDocument<256> doc;
  doc["food_level"]  = calcLevelPercent(distFood, FOOD_CONTAINER_CM);
  doc["water_level"] = calcLevelPercent(distWater, WATER_CONTAINER_CM);
  if (!isnan(temp)) doc["temperature"] = temp;
  if (!isnan(hum))  doc["humidity"]    = hum;
  doc["is_feeding"]  = isFeeding;
  doc["ip"]          = WiFi.localIP().toString();
  
  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleRoot() {
  server.send(200, "text/plain", "Pet Feeder ESP32 Online! IP: " + WiFi.localIP().toString());
}

void handleNotFound() {
  server.send(404, "text/plain", "Not Found");
}

// ===== SETUP =====
void setup() {
  Serial.begin(115200);
  Serial.println("\n🐾 Pet Feeder ESP32 Starting...");
  
  // GPIO
  pinMode(TRIG_FOOD,  OUTPUT);
  pinMode(ECHO_FOOD,  INPUT);
  pinMode(TRIG_WATER, OUTPUT);
  pinMode(ECHO_WATER, INPUT);
  pinMode(LED_STATUS, OUTPUT);
  
  // Servo
  feedServo.attach(SERVO_PIN);
  feedServo.write(SERVO_CLOSED);
  
  // DHT
  dht.begin();
  
  // WiFi
  Serial.printf("Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.printf("✅ WiFi Connected! IP: %s\n", WiFi.localIP().toString().c_str());
  
  // Blink LED on success
  for (int i = 0; i < 3; i++) {
    digitalWrite(LED_STATUS, HIGH); delay(100);
    digitalWrite(LED_STATUS, LOW);  delay(100);
  }
  
  // HTTP Endpoints
  server.on("/",       handleRoot);
  server.on("/feed",   handleFeed);
  server.on("/status", handleStatus);
  server.onNotFound(handleNotFound);
  server.begin();
  
  Serial.println("🌐 HTTP Server started");
  Serial.printf("  /feed?amount=50   - Dispense food\n");
  Serial.printf("  /status           - Get sensor data\n");
  
  // Send initial status
  sendStatusToServer();
}

// ===== LOOP =====
void loop() {
  server.handleClient();
  
  // Periodic status report
  if (millis() - lastStatusReport >= STATUS_INTERVAL) {
    lastStatusReport = millis();
    sendStatusToServer();
  }
  
  delay(10);
}
