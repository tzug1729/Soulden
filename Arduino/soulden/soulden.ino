#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

#define SERVICE_UUID "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
#define CHAR_UUID    "6e400003-b5a3-f393-e0a9-e50e24dcca9e"

const int THRESHOLD = 300;   

BLECharacteristic* pChar;
bool connected = false;

class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* s)    { connected = true; }
  void onDisconnect(BLEServer* s) { connected = false; s->getAdvertising()->start(); }
};

int prev2 = -1;
int prev1 = -1;
int windowMax = 0;
int windowMin = 4095;
unsigned long lastSend = 0;

void setup() {
  Serial.begin(115200);
  delay(1000); 

  BLEDevice::init("Soulden");
  BLEServer* server = BLEDevice::createServer();
  server->setCallbacks(new ServerCallbacks());
  BLEService* service = server->createService(SERVICE_UUID);
  pChar = service->createCharacteristic(
    CHAR_UUID,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pChar->addDescriptor(new BLE2902());
  service->start();
  server->getAdvertising()->start();
  Serial.println("BLE start");
}

void loop() {
  int current = analogRead(A0);

  if (prev2 >= 0 && prev1 >= 0) {
    int value = prev1;
    if (abs(prev1 - prev2) > THRESHOLD &&
        abs(prev1 - current) > THRESHOLD &&
        abs(prev2 - current) <= THRESHOLD) {
      value = (prev2 + current) / 2;
    }
    if (value > windowMax) windowMax = value;
    if (value < windowMin) windowMin = value;
  }
  prev2 = prev1;
  prev1 = current;

  if (millis() - lastSend >= 50) {
    String s = String(windowMax) + "," + String(windowMin);
    Serial.println(s);
    if (connected) {
      pChar->setValue(s.c_str());
      pChar->notify();
    }
    windowMax = 0;
    windowMin = 4095;
    lastSend = millis();
  }

  delay(2);
}