// RelayClaw: bench prototype for FOUR POSITIONAL hobby servos only.
// Leave disabled until the mechanism has been calibrated. No motors or relays on GPIO.
#include <Servo.h>
#include <stdio.h>
#include <string.h>
const bool CALIBRATED = false;
const byte ENABLE_PIN=7, pins[4]={3,5,6,9};
// X left/right, Y near/far, lift up/down, jaws open/closed. Replace after calibration.
const int low[4]={70,70,75,80},high[4]={110,110,105,100};
Servo axes[4];
int target[4]={50,50,0,0},positionNow[4]={50,50,0,0};
bool armed=false,cycle=false;
unsigned long last=0,start=0,stepTime=0;
char line[32];byte length=0;
int angle(byte i){return map(positionNow[i],0,100,low[i],high[i]);}
void halt(){
 for(byte i=0;i<4;i++)axes[i].detach();
 armed=false;cycle=false;
}
void setup(){pinMode(ENABLE_PIN,INPUT_PULLUP);Serial.begin(115200);}
void command(){
 if(!strcmp(line,"STOP")){halt();return;}
 if(!CALIBRATED||digitalRead(ENABLE_PIN)!=LOW){halt();return;}
 if(!strcmp(line,"HELLO")){
   if(!armed){
     for(byte i=0;i<4;i++){
       positionNow[i]=target[i]=i<2?50:0;
       axes[i].write(angle(i));axes[i].attach(pins[i]);
     }
     armed=true;
   }
 }else{
   int x=0,y=0;char op=0;
   if(!armed||sscanf(line,"%c %d %d",&op,&x,&y)!=3||(op!='M'&&op!='G')||x<5||x>95||y<5||y>95)return;
   if(!cycle){
     target[0]=x;target[1]=y;
     if(op=='G'){cycle=true;start=millis();}
   }
 }
 last=millis();Serial.println("RELAY_OK");
}
void loop(){
 unsigned long t=millis();
 if(armed&&(digitalRead(ENABLE_PIN)!=LOW||t-last>650))halt();
 while(Serial.available()){
   char c=Serial.read();
   if(c=='\n'){line[length]='\0';command();length=0;}
   else if(length<sizeof(line)-1)line[length++]=c;
   else{length=0;halt();}
 }
 if(!armed)return;
 t=millis();
 if(cycle){
   unsigned long dt=t-start;
   if(dt>=500)target[2]=100;
   if(dt>=1000)target[3]=100;
   if(dt>=1500)target[2]=0;
   if(dt>=2050){target[0]=9;target[1]=90;}
   if(dt>=2700)target[3]=0;
   if(dt>=3200){cycle=false;target[0]=target[1]=50;}
 }
 if(t-stepTime>=20){
   stepTime=t;
   for(byte i=0;i<4;i++){
     int diff=target[i]-positionNow[i];
     positionNow[i]+=constrain(diff,-5,5);
     axes[i].write(angle(i));
   }
 }
}
