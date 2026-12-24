# Optional four-servo prototype

The simulator requires no hardware. This sketch is a reference for a small, enclosed tabletop rig with four positional servos. It is not a controller for a commercial cabinet, a stepper gantry, a hanging load or a continuous-rotation winch. No real mechanism has been calibrated or tested with this project.

## Interface

Use an Arduino Uno-compatible board with the Servo library, USB data cable, fixed webcam, host computer running Chrome or Edge with Web Serial, and four limited-travel linkages. A designer must provide the mechanism and independent protection appropriate to the hardware.

| Pin | Function |
| --- | --- |
| D3 | X positional servo signal |
| D5 | Y positional servo signal |
| D6 | Lift positional servo signal |
| D9 | Jaw positional servo signal |
| D7 | Local enable input with internal pull-up. Open disables motion. Closed to ground permits the handshake. |

The pin table describes logic signals only. Use a separately sized regulated servo supply, common signal reference and an independent physical power cutoff. Do not draw servo power from USB or GPIO. Detaching a servo signal may release a load. Provide mechanical stops and a support that prevents falls. Do not rely on the sketch or a browser for emergency shutdown.

## Commissioning

1. Keep the actuator supply disconnected. Inspect your wiring, stop system and travel limits. Use only a guarded, low-force mechanism. Keep people outside its reach.
2. Open RelayClaw/RelayClaw.ino in Arduino IDE and select the correct board and serial port. The Servo library is required. The default CALIBRATED value is false and the sketch refuses motion.
3. Determine each servo's safe range independently with the linkage disconnected. Set low and high in the sketch for the actual mechanism. Verify the neutral position, the open jaw and lift clearance. The example values are placeholders. Confirm the chute corresponds to X 9, Y 90. Only then set CALIBRATED to true and upload. Close the IDE serial monitor.
4. Run the local server. In the localhost tab select Claw Arcade, then Connect physical claw. Allow the specific USB port and a camera aimed only at the play area. The page sends a handshake and waits for a response. Enabling resets the queue. Use the direction pad while watching the camera.
5. With no load and a local operator, verify each movement, timing, enable switch, loss of connection, camera delay and independent power cutoff before any player trial. Stop if the mechanism binds or the view freezes. The camera stream is available to every room participant. Clips may be saved on their devices. Use only with permission.
6. Stop physical mode and isolate power before leaving. If the browser is hidden or the serial link is lost, the heartbeat should expire. A new handshake is required after a stop.

## Serial protocol

115200 baud, newline-delimited ASCII. HELLO arms a calibrated, enabled board. M x y sets normalized coordinates from 5 to 95. G x y requests a single timed lowering, grasp, lift and release cycle. The controller ignores new targets during that cycle. STOP detaches outputs. Accepted requests return RELAY_OK. While armed, the browser repeats targets about every 125 ms. The prototype drops servo signals after 650 ms without valid commands. This is open-loop positioning. No limit sensors, load sensing, collision detection or automatic prize detection are implemented.
