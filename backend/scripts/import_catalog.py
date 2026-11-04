"""One-time import of NTC catalogue products extracted from the Selec, Multispan and Trinity PDF catalogues."""
import os
import io
import uuid
import asyncio
from datetime import datetime, timezone
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from storage import put_object, APP_NAME  # noqa: E402

SRC = Path("/root/catalog_src")
PDF = {"selec": SRC / "selec.pdf", "multispan": SRC / "multispan.pdf", "trinity": SRC / "trinity.pdf"}
now = lambda: datetime.now(timezone.utc).isoformat()

NEW_CATEGORIES = [
    ("Energy & Power Meters", "energy-power-meters", "Multifunction, energy and panel meters for electrical monitoring.", "activity", 12),
    ("Temperature & Process Controllers", "process-controllers", "PID and temperature controllers for heating, cooling and process control.", "thermometer", 13),
    ("Power Supplies", "power-supplies", "Switched mode power supplies for control panels.", "battery", 14),
]
BRANDS = [("Selec", "selec", "Selec Controls – meters, PLCs, HMIs, VFDs, timers, relays and controllers."),
          ("Atsel", "atsel", "Atsel range of HMIs and VFDs, featured in the Selec Controls catalogue."),
          ("Multispan", "multispan", "Multispan – measurement & control instruments since 1986."),
          ("Trinity", "trinity", "Trinity Energy Systems – energy management & power quality solutions.")]

S = lambda *pairs: [{"key": k, "value": v} for k, v in pairs]

PRODUCTS = [
    dict(name="MiBRX Modular PLC", model="MiBRX Series (Rail Mount)", brand="selec", category="plcs", img="s46_6", pdf=("selec", [46, 47]), showcase=1, featured=True,
         short="Micro modular PLC with pluggable display, flexible I/O card selection and RTC time-switch functions.",
         overview="The Selec MiBRX series is a micro modular PLC system for DIN-rail mounting. It combines a pluggable display with flexible I/O card selection so the controller can be configured to the exact needs of a machine, and can be expanded as the application grows.",
         specs=S(("Mounting", "Rail mount"), ("Communication", "RS485 Modbus RTU protocol (Master - Slave)"), ("Display type", "LCD with green backlight, 2 lines x 8 characters"), ("Digital output", "4 Relay, 5A NO type @ 250VAC / 30VDC"), ("Fast input", "5kHz (PNP)"), ("Analog input", "1 (Voltage 0-10V), 12 bit"), ("Program memory", "112 Kb / 240 Kb (by model)"), ("Supply voltage", "18 to 30V AC / 100 to 270V AC (by model)")),
         features=["Modular PLC with pluggable display", "Flexible IO card selection", "Expandable", "RTC with time switch functions (optional on some models)"],
         apps=["Machine automation", "Panel builders & OEMs", "Small process control systems"]),
    dict(name="FLEXYS GT35 PLC with 3.5\" Touch Screen", model="FLEXYS GT35", brand="selec", category="plcs", img="s49_2", pdf=("selec", [49]), featured=True,
         short="PLC with built-in 3.5\" TFT touch screen, flexible I/O card selection and real time clock.",
         overview="FLEXYS GT35 from the Selec Flexys series is a flexible I/O PLC solution with an integrated 3.5\" TFT touch screen. I/O cards are selected to suit the application, with RTC and expansion support.",
         specs=S(("Dimensions", "99(H) x 99(W) x 110(D) mm"), ("Display", "TFT 3.5\" diagonal touch screen, 320x240"), ("Keys", "5 function keys + 1 system key"), ("I/O", "3 I/O slots"), ("Digital inputs", "4 / 10 / 14 per card, PNP (6 - 30V DC)"), ("Relay outputs", "4 / 8 per card, NO type 5A @ 230V AC / 30V DC"), ("Analog inputs", "3 / 4 / 6 channels per card (TC, RTD, 0-10V, 0-20mA, NTC)"), ("Program memory", "221KB"), ("Communication", "RS485 MODBUS RTU, Proprietary protocol"), ("RTC", "Yes"), ("Expansion", "Yes")),
         features=["3.5\" LCD with touch screen", "Flexible I/O card selection", "Real time clock", "Expandable"],
         apps=["Machine control with built-in operator interface", "Process automation"]),
    dict(name="Flexys Panel TX4 PLC", model="FLEXYS PANEL TX4", brand="selec", category="plcs", img="s49_1", pdf=("selec", [49]),
         short="Panel PLC with 4x16 character LCD, 18 keys and flexible I/O card selection.",
         overview="Flexys Panel TX4 is a panel-mount PLC from the Selec Flexys series with a 4x16 character backlit LCD and keypad for operator interaction.",
         specs=S(("Dimensions", "99(H) x 99(W) x 110(D) mm"), ("Display", "LCD with backlight, 4x16 character, font size 5x7mm"), ("Keys", "18 keys (14 user configurable)"), ("Communication", "RS485 MODBUS RTU protocol"), ("Program memory", "221KB"), ("RTC", "Yes"), ("Expansion", "Yes")),
         features=["PLC with flexible I/O card selection", "Real time clock", "Expandable"], apps=["Machine control", "Panel builders"]),
    dict(name="DIGIX-1 Compact PLC with Built-in HMI", model="DIGIX-1", brand="selec", category="plcs", img="s50_0", pdf=("selec", [50]),
         short="Compact PLC with built-in 2-line 8-character LCD HMI, 8 digital inputs and 5 relay outputs.",
         overview="The Selec DIGIX-1 is a compact PLC with a built-in HMI, ideal for small machines where a separate operator panel is not required.",
         specs=S(("Dimensions", "94(H) x 70(W) x 67(D) mm"), ("Display", "2 x 8 character LCD"), ("Keys", "5 keys (4 user configurable)"), ("Digital inputs", "8, PNP (6 - 30V DC)"), ("Maximum counting frequency", "FC0 (I0 & I1) - 5KHz, normal digital input 30Hz"), ("Digital outputs", "5 Relay, 5A NO type @230V AC / 30V DC (Resistive)"), ("Program memory", "112KB"), ("Communication", "RS485 Modbus RTU protocol"), ("Supply voltage", "18 - 30V DC / 100 - 270V AC/DC")),
         features=["Compact PLC with built in HMI", "2 line 8 character LCD", "RS485 MODBUS RTU protocol", "LED indication for input, output & communication status"],
         apps=["Small machines", "Pumps & utilities", "Sequencing applications"]),
    dict(name="SP112-GT70 7\" HMI Touch Panel", model="SP112-GT70", brand="atsel", category="hmis", img="s54_0", pdf=("selec", [54]), showcase=2, featured=True,
         short="7\" resistive touch screen HMI, 800 x 480, with Ethernet / serial communication, recipes and data logging.",
         overview="The SP112-GT70 Human Machine Interface offers a 7\" diagonal resistive touch screen with multiple communication ports, in-built third party PLC protocols, user management, recipe management and data logging.",
         specs=S(("Display", "7\" diagonal resistive touch screen"), ("Resolution", "800 x 480 pixels"), ("Dimensions", "146(H) x 200(W) x 32(D) mm"), ("User memory", "256M Flash + 256M DRAM"), ("Supply voltage", "24 V DC (20.4~28.8 V DC)"), ("COM port 1", "RS485 / RS422 MODBUS RTU protocol"), ("COM port 2", "RS485 MODBUS RTU protocol"), ("COM port 3", "RS232 MODBUS RTU protocol, multiple communication protocols"), ("USB host", "USB2.0 x1"), ("Operating temperature", "0° - 50° C"), ("Data logging", "Yes"), ("RTC", "Yes")),
         features=["Ethernet / Serial communication", "User management", "Recipe management", "Data logging", "Update program by USB flash", "In-built third party PLC protocols", "Thermal printer support", "In-built buzzer for alarm condition"],
         apps=["Operator interface for PLC systems", "Machine visualisation", "Process monitoring"]),
    dict(name="SP112-GT40 4.3\" HMI Touch Panel", model="SP112-GT40", brand="atsel", category="hmis", img="s54_2", pdf=("selec", [54]),
         short="4.3\" resistive touch screen HMI, 480 x 272, compact operator panel.",
         overview="Compact 4.3\" member of the SP112 HMI family with the same feature set: multiple communication ports, recipes, user management and data logging.",
         specs=S(("Display", "4.3\" diagonal resistive touch screen"), ("Resolution", "480 x 272 pixels"), ("Dimensions", "102(H) x 138(W) x 32(D) mm"), ("Supply voltage", "24 V DC (20.4~28.8 V DC)"), ("Operating temperature", "0° - 50° C")),
         features=["Ethernet / Serial communication", "Recipe management", "Data logging", "In-built third party PLC protocols"], apps=["Compact machines", "Panel operator stations"]),
    dict(name="SP112-GT100 10\" HMI Touch Panel", model="SP112-GT100", brand="atsel", category="hmis", img="s54_1", pdf=("selec", [54]),
         short="10\" resistive touch screen HMI, 1024 x 600, for large visualisation screens.",
         overview="The largest SP112 HMI with a 10\" diagonal resistive touch screen for detailed process visualisation.",
         specs=S(("Display", "10\" diagonal resistive touch screen"), ("Resolution", "1024 x 600 pixels"), ("Dimensions", "193(H) x 273(W) x 32(D) mm"), ("Supply voltage", "24 V DC (20.4~28.8 V DC)"), ("Operating temperature", "0° - 50° C")),
         features=["Ethernet / Serial communication", "User management", "Recipe management", "Data logging", "Thermal printer support"], apps=["SCADA-style plant visualisation", "Large machine operator panels"]),
    dict(name="VFD-L Variable Frequency Drive", model="VFD-L", brand="selec", category="vfds", img="s58_0", pdf=("selec", [58]), showcase=3, featured=True,
         short="Single phase 230 VAC variable frequency drive with built-in PI, simple PLC multi-speed and MODBUS.",
         overview="Selec VFD-L is a compact AC drive for single phase 230 VAC supply, offering V/F control, built-in PI, multi-speed running via simple PLC feature, automatic energy saving and automatic voltage regulation.",
         specs=S(("Rated input voltage / frequency", "Single Phase 230 VAC 50Hz / 60 Hz"), ("Permissible voltage fluctuation", "230 VAC ±15%"), ("Permissible frequency fluctuation", "±5%"), ("Frequency control range", "0.1 ~ 400.0 Hz"), ("Frequency resolution", "Digital 0.1Hz, Analog 0.1 Hz"), ("Overload capacity", "150% for 1min, 180% for 10s, 200% for 1s"), ("V/F mode", "4 pre-set V/F mode and 1 user defined V/F program"), ("Operation commands", "Keypad, external terminals, MODBUS communication")),
         features=["Multi speed running with built-in simple PLC", "Built-in PI", "Built-in counter", "Automatic energy saving operation", "Automatic voltage regulation"],
         apps=["Conveyors", "Fans & pumps", "Mixers and general machinery"]),
    dict(name="VFD-S Variable Frequency Drive", model="VFD-S", brand="selec", category="vfds", img="s58_1", pdf=("selec", [58]),
         short="Single phase 230 VAC compact variable frequency drive with keypad and MODBUS control.",
         overview="Selec VFD-S compact variable frequency drive for single phase motors applications, with keypad, external terminal and MODBUS operation.",
         specs=S(("Rated input voltage / frequency", "Single Phase 230 VAC 50Hz / 60 Hz"), ("Permissible voltage fluctuation", "230 VAC ±15%"), ("Frequency control range", "0.1 ~ 400.0 Hz"), ("Operation commands", "Keypad, external terminals, MODBUS communication")),
         features=["Built-in PI", "Automatic energy saving operation", "Automatic voltage regulation"], apps=["Small conveyors", "Fans & pumps"]),
    dict(name="Atsel FD100 Variable Frequency Drive", model="FD100", brand="atsel", category="vfds", img="s59_0", pdf=("selec", [59]), featured=True,
         short="Variable frequency drive for single phase 230 VAC and three phase 415 VAC motors.",
         overview="The Atsel FD100 VFD supports single phase 230 VAC and three phase 415 VAC supplies with V/F control, torque boost, built-in PI and multi-speed running.",
         specs=S(("Rated input voltage / frequency", "1Ø 230 VAC / 3Ø 415 VAC, 50Hz / 60Hz"), ("Permissible voltage fluctuation", "187 to 253 VAC (1Ø), 320 to 460 VAC (3Ø)"), ("Frequency control range", "0.1 ~ 400.0 Hz"), ("Overload capacity", "G type 150% rated current for 1 min, P type 120% for 1 min"), ("Torque boost", "Manual boost 0 - 15%"), ("V/F mode", "3 preset V/F mode and V/F program"), ("Output signal", "Fault alarm output (250V/2A contact), open collector output")),
         features=["Multi speed running", "Built-in PI", "Automatic energy saving operation", "Automatic voltage regulation", "Forward / Reverse, jogging, multi speed control"],
         apps=["Industrial motors", "Pumps & fans", "Material handling"]),
    dict(name="MFM384 Multifunction Meter", model="MFM384", brand="selec", category="energy-power-meters", img="s3_0", pdf=("selec", [3]), showcase=6, featured=True,
         short="Class 0.5S / Class 1 multifunction meter with 31st harmonic %THD, demand measurement and RS485 MODBUS.",
         overview="Selec MFM384 is a 96x96 panel multifunction meter that measures voltage, current, frequency, power factor, power and energy with import/export energy and demand measurement.",
         specs=S(("Dimensions", "96(H) x 96(W) x 50(D) mm"), ("Accuracy class", "Class 0.5S / Class 1"), ("Rated input voltage", "11 to 300V AC (L-N), 19 to 519V AC (L-L)"), ("Rated input current", "Nominal 5A AC (Min 11mA; Max 6A)"), ("Display", "4 rows of 4 digits, bar graph for current, 1 row of 8 digits for energy"), ("Communication", "RS485 MODBUS RTU protocol"), ("Supply voltage", "85 to 300V AC")),
         features=["Import / Export energy", "%THD up to 31st level", "Demand measurement", "Phase sequence indication", "Run hour"],
         apps=["Electrical panels (PCC / MCC)", "Energy monitoring", "Building management"]),
    dict(name="MFM376 Multifunction Meter", model="MFM376", brand="selec", category="energy-power-meters", img="s3_3", pdf=("selec", [3]),
         short="Class 1 multifunction meter with 7 segment LED display, THD and demand measurement.",
         overview="Selec MFM376 multifunction meter with bright 7 segment LED display for 3 phase electrical networks.",
         specs=S(("Dimensions", "96(H) x 96(W) x 49(D) mm"), ("Accuracy class", "Class 1"), ("Rated input voltage", "11 to 300V AC (L-N), 19 to 519V AC (L-L)"), ("Rated input current", "Nominal 5A AC (Min 14mA; Max 6A)"), ("Display", "7 segment LED")),
         features=["Single pulse output", "%THD up to 31st level", "Demand measurement", "RS485 MODBUS RTU protocol"], apps=["Electrical panels", "Energy monitoring"]),
    dict(name="MPR-3M Motor Protection Relay", model="MPR-3M", brand="selec", category="relays", img="s27_0", pdf=("selec", [27]),
         short="DIN-rail motor protection relay for single phasing, phase sequence, asymmetry, under current and overload.",
         overview="Selec MPR-3M protects three phase motors against single phasing, phase sequence & asymmetry faults, under current and overload (IDMT curve), with test and reset via front or remote.",
         specs=S(("Dimensions", "90(H) x 52.5(W) x 73(D) mm"), ("Auxiliary supply", "230 / 415V AC ±15%"), ("Electrical connection", "3Ø - 3W"), ("Display", "3 LED indication"), ("Mode", "Auto / Manual / Remote"), ("Output contact", "2 C/O (DPDT)"), ("Output rating", "5A @ 240V AC / 28V DC"), ("Accuracy", "Time ±5% of setting ±100ms, Current ±5% of set value")),
         features=["Single phasing, phase sequence & asymmetry protection", "Under current and overload trip", "Test and reset function via front / remote"], apps=["Pumps", "Compressors", "Motor control centres"]),
    dict(name="MPR-341-2 Digital Motor Protection Relay", model="MPR-341-2", brand="selec", category="relays", img="s27_1", pdf=("selec", [27]), showcase=5, featured=True,
         short="96x96 digital motor protection relay with overload (NEMA class), earth fault, lock current and phase protection.",
         overview="Selec MPR-341-2 is a panel-mount digital motor protection relay with 4-digit LED display, monitoring overload as per NEMA class curve, over/under current, current asymmetry, lock current, earth fault and phase failure / sequence.",
         specs=S(("Dimensions", "96(H) x 96(W) x 50(D) mm"), ("Display", "7 segment, 4 digits LED"), ("Supply voltage", "90V to 270V AC / DC"), ("Over load", "Class 5, 10, 15, 20, 30"), ("Over current", "4A to 480A"), ("Under current", "1A to 79A"), ("Earth fault", "1A to 160A"), ("Output contact", "2 x 1 C/O (SPDT)"), ("Accuracy", "Current ±5% of Ir ±1 digit, Timing ±5% + 100msec")),
         features=["Overload protection as per NEMA class curve", "Over / under current, current asymmetry, lock current", "Earth fault, phase failure & sequence", "Test & reset via front / remote"], apps=["Critical motors", "Pump stations", "Process plants"]),
    dict(name="TC344AX Temperature Controller", model="TC344AX", brand="selec", category="process-controllers", img="s38_2", pdf=("selec", [39]),
         short="96x96 dual display temperature controller with TC / RTD input and relay or SSR control output.",
         overview="Selec TC344AX from the AX series is a dual-display temperature controller accepting thermocouple or RTD input with auto-tune PID or ON-OFF control.",
         specs=S(("Dimensions", "96(H) x 96(W) x 73(D) mm"), ("Display", "Dual display"), ("Set point", "Single set point"), ("Input type", "Thermocouple (J, K, T, R, S) / RTD (PT100)"), ("Control mode", "Autotune PID or ON - OFF"), ("Control output", "Relay or SSR"), ("Accuracy", "TC 0.25% of F.S. ±1; R & S 0.5% of F.S. ±2; RTD 0.1% of F.S. ±1")),
         features=["Dual display", "TC / RTD input", "Control output: Relay or SSR"], apps=["Ovens & furnaces", "Plastic machinery", "Heating systems"]),
    dict(name="TC303AX Temperature Controller", model="TC303AX", brand="selec", category="process-controllers", img="s38_7", pdf=("selec", [39]),
         short="96x96 single display temperature controller with TC / RTD input.",
         overview="Selec TC303AX is a single-display, single set point temperature controller from the AX series.",
         specs=S(("Dimensions", "96(H) x 96(W) x 73(D) mm"), ("Display", "Single display"), ("Set point", "Single set point"), ("Input type", "Thermocouple (J, K, T, R, S) / RTD (PT100)"), ("Control mode", "Autotune PID or ON - OFF")),
         features=["Single display", "TC / RTD input", "Control output: Relay or SSR"], apps=["Heating applications", "Process machinery"]),
    dict(name="PID330 PID Controller", model="PID330", brand="selec", category="process-controllers", img="s40_3", pdf=("selec", [40]),
         short="96x96 dual display, dual set point PID controller with TC / RTD input.",
         overview="Selec PID330 PID controller in 96x96 format with dual display and dual set point for thermocouple and RTD inputs.",
         specs=S(("Dimensions", "96(H) x 96(W) x 74.5(D) mm"), ("Display", "Dual display"), ("Set point", "Dual set point"), ("Input type", "Thermocouple (J, K, T, R, S) / RTD (PT100)"), ("Control output", "Relay : SPST : 5A resistive @ 250V AC / 30V DC"), ("Auxiliary output", "Relay")),
         features=["Dual display, dual set point", "TC / RTD input", "Relay control & auxiliary output"], apps=["Furnaces", "Extruders", "Process heating"]),
    dict(name="PT380 8-Channel Programmable Timer", model="PT380", brand="selec", category="timers", img="s34_0", pdf=("selec", [34]), featured=True,
         short="8 channel programmable timer with parallel / sequential operation and cascade output for expansion.",
         overview="Selec PT380 is a 96x96 programmable timer with eight channels, four functions and parallel or sequential operation, with cascade output to expand channels.",
         specs=S(("Dimensions", "96(H) x 96(W) x 100(D) mm"), ("Channels", "8"), ("Functions", "4 functions"), ("Operation", "Parallel / Sequential"), ("Expansion", "Cascade output for channel expansion")),
         features=["8 channels", "Parallel / sequential operation", "Cascade output for channel expansion"], apps=["Sequential machine operations", "Dust collector / bag filter sequencing", "Process cycles"]),
    dict(name="XT346 Multifunction Digital Timer", model="XT346", brand="selec", category="timers", img="s34_6", pdf=("selec", [34]),
         short="96x96 multifunction digital timer, 4 functions, 9 time ranges.",
         overview="Selec XT346 is a multifunction digital timer in 96x96 format offering ON delay, interval and cyclic modes across 9 time ranges.",
         specs=S(("Dimensions", "96(H) x 96(W) x 73(D) mm"), ("Functions", "Multi function (4 functions)"), ("Time ranges", "9 time ranges"), ("Modes", "ON delay / Interval / Cyclic ON first / Cyclic OFF first"), ("Output contact", "2 C/O SPDT"), ("Contact rating", "5A @ 250V AC or 24V AC / DC"), ("Accuracy", "±0.5% of F.S. or 50ms")),
         features=["Multi function (4 functions)", "9 time ranges", "Front panel, remote and power interruption reset"], apps=["Machine timing", "Panel automation"]),
    dict(name="TS1W1 Digital Weekly Time Switch", model="TS1W1-1-20A-230V-CE", brand="selec", category="timers", img="s31_7", pdf=("selec", [31, 33]),
         short="DIN-rail digital weekly time switch with 20A output, 230V AC.",
         overview="Selec TS1W1 is a digital daily / weekly time switch for automatic switching of loads like lighting, pumps and HVAC.",
         specs=S(("Order code", "TS1W1-1-20A-230V-CE"), ("Supply voltage", "230V AC"), ("Output rating", "20A")),
         features=["Daily / weekly programming", "DIN rail mounting"], apps=["Street & signage lighting", "Pumps", "HVAC scheduling"]),
    dict(name="RS-40A Solid State Relay", model="RS-40A", brand="multispan", category="relays", img="m5_0", pdf=("multispan", [5]),
         short="40A zero cross solid state relay, 4-32V DC control input, 24-480V AC output.",
         overview="Multispan solid state relay for silent, wear-free switching of AC loads, available in 25A, 40A, 50A & 70A ratings.",
         specs=S(("Dimensions", "62 x 45 x 25 mm"), ("Input", "4 - 32V DC / 4 - 16mA"), ("Output", "24 - 480V AC"), ("PIV", "800V")),
         features=["Input LED indication", "Zero cross over SSR design", "Available in 25A, 40A, 50A & 70A"], apps=["Heater control", "Temperature control panels"]),
    dict(name="PS24-5A Switched Mode Power Supply 120W", model="PS24-5A", brand="multispan", category="power-supplies", img="m5_1", pdf=("multispan", [5]),
         short="120W, 24V DC 5A SMPS with overload, over voltage, short circuit and over temperature protection.",
         overview="Multispan PS24-5A is a 120W switched mode power supply delivering 24V DC 5A for control panels and automation systems.",
         specs=S(("Dimensions", "105 x 45 x 110 mm"), ("Input", "100V - 270V AC"), ("Output", "24V DC, 5A"), ("Rated power", "120W"), ("Protection", "Over load, over voltage, output short circuit, over temperature")),
         features=["120W rated power", "Complete protection suite"], apps=["PLC & HMI supply", "Sensor & actuator supply", "Control panels"]),
    dict(name="PTC-1202A-M1 PID Temperature Controller", model="PTC-1202A-M1", brand="multispan", category="process-controllers", img="m14_1", pdf=("multispan", [14]), showcase=8, featured=True,
         short="96x96 universal PID controller with configurable TC / RTD / analog input and RS-485 Modbus option.",
         overview="Multispan PTC-1202A-M1 universal PID controller with configurable J / K / PT-100 and analog inputs, three outputs and optional RS-485 Modbus communication.",
         specs=S(("Dimensions", "96 x 96 x 54 mm"), ("Panel cutout", "92 x 92 mm"), ("Input", "J / K / PT-100 2 or 3 wire, 0-10V DC / 4-20mA / 0-20mA (configurable)"), ("Input range", "J 0°C to 600°C, K 0°C to 1200°C, PT-100 -99°C to 400°C"), ("Output 1 & 2", "Relay 1C/O 5A, 230V AC or SSR drive 12V DC, 20mA"), ("Output 3", "0-10V DC / 4-20mA DC (control / retransmission)"), ("Communication", "RS-485 Modbus (optional)"), ("Control action", "PID / ON-OFF (configurable)"), ("Accuracy", "±1% of FSD"), ("Supply", "100 - 250V AC (SMPS), 50/60Hz")),
         features=["Universal configurable input", "Retransmission output", "Optional RS-485 Modbus"], apps=["Process heating", "Plastic & rubber machinery", "Food processing"]),
    dict(name="CMS-5X Color Mark Sensor", model="CMS-5X", brand="multispan", category="sensors", img="m29_0", pdf=("multispan", [29]), showcase=4, featured=True,
         short="RGB color mark sensor for packaging machines & printing industries, 2 ms response, NPN / PNP output.",
         overview="Multispan CMS-5X color mark sensor detects registration marks on packaging film and printed material using red, green and blue emission, with mark and background teach buttons.",
         specs=S(("Power supply", "12 - 24V DC"), ("Current consumption", "35mA max. @ 24V DC"), ("Output", "NPN / PNP output"), ("Output current", "25mA max"), ("Response time", "2 millisecond"), ("Operating distance", "10mm - 15mm"), ("Minimum spot diameter", "5mm"), ("Emission type", "RED (630nm) GREEN (520nm) BLUE (465nm)"), ("Ambient light rejection", "Yes"), ("Operating temperature", "-10 to 50°C"), ("Housing / Lens", "ABS / Glass"), ("Connection", "Shielded 4 wire cable")),
         features=["Mark LED, output LED and background LED indication", "Mark and background teach buttons", "Ambient light rejection"], apps=["Packaging machines", "Printing industries", "Pouch & label registration"]),
    dict(name="APFC 112 Automatic Power Factor Controller", model="APFC 112", brand="multispan", category="apfc-controllers", img="m34_2", pdf=("multispan", [34]), showcase=7, featured=True,
         short="12 step intelligent PF correction relay with graphical LCD, alarm and fan relays, Class 0.5.",
         overview="Multispan APFC 112 is a 144x144 automatic power factor controller with graphical LCD display, switching up to 12 capacitor bank steps plus alarm and fan relays.",
         specs=S(("Dimensions", "144 x 144 x 70 mm"), ("Panel cutout", "137 x 137 mm"), ("Input current", "0.01 to 5A AC (CT ratio selectable 5/5A to 9999/5A)"), ("Controlling PF range", "+1.000 (Lag) to -1.000 (Lead)"), ("Input voltage", "300 to 520V AC (P-P) CAT III"), ("Output", "12 relays for capacitor bank + 1 alarm relay + 1 fan relay"), ("Control mode", "KVAR / Intel / Manual"), ("Scan time", "1 sec to 999.9 sec"), ("Accuracy", "Class 0.5")),
         features=["Graphical LCD display", "Programmable KVAR hysteresis", "Capacitor bank sensing method selection"], apps=["APFC panels", "Industrial power factor correction", "Penalty avoidance"]),
    dict(name="APFC 96-L6 Power Factor Controller", model="APFC 96-L6", brand="multispan", category="apfc-controllers", img="m34_3", pdf=("multispan", [34]),
         short="96x96 six step automatic power factor controller with single CT true RMS sensing.",
         overview="Compact Multispan APFC 96-L6 switching 6 capacitor steps with auto, manual, KVAR and rotational control modes.",
         specs=S(("Dimensions", "96 x 96 x 54 mm"), ("Panel cutout", "92 x 92 mm"), ("Input current", "50mA to 5A AC (CT ratio selectable 5/5A to 9995/5A)"), ("Controlling PF range", "+0.80 (Lag) to -0.80 (Lead)"), ("Input voltage", "30 to 520V AC (P-P) CAT III"), ("Sensing", "Single CT based, true RMS"), ("Output", "6 relays for capacitor bank"), ("Accuracy", "Class 1.0 as per IEC 62053-22"), ("Supply", "230V AC ±20%, 50Hz")),
         features=["Auto / Manual / KVAR / Rotational control modes", "Single CT sensing"], apps=["Small APFC panels", "Commercial buildings"]),
    dict(name="ELR-19N Earth Leakage Relay", model="ELR-19N", brand="multispan", category="relays", img="m35_1", pdf=("multispan", [35]),
         short="96x96 earth leakage relay, 30mA to 3A via external CBCT, Class 0.5.",
         overview="Multispan ELR-19N earth leakage relay works with an external core balance CT to detect leakage currents from 30mA to 3A.",
         specs=S(("Dimensions", "96 x 96 x 54 mm"), ("Panel cutout", "92 x 92 mm"), ("Input signal", "30mA to 3A AC through external CBCT"), ("Output", "1 Relay (NO-C-NC) 5A, 230V AC resistive load"), ("Accuracy", "Class 0.5"), ("Supply", "100 to 270V AC (SMPS), 50/60Hz")),
         features=["RS-485 Modbus available on request", "CBCT available as per required inner diameter"], apps=["Electrical safety in panels", "Feeder protection"]),
    dict(name="MFM-13 Multifunction Meter", model="MFM-13", brand="multispan", category="energy-power-meters", img="m42_0", pdf=("multispan", [42]),
         short="96x96 multifunction meter measuring kW, kVA, kVAr, energy, PF, frequency and load hours, Class 0.5.",
         overview="Multispan MFM-13 multifunction meter displays complete electrical parameters on a bright LED display.",
         specs=S(("Dimensions", "96 x 96 x 54 mm"), ("Panel cutout", "92 x 92 mm"), ("Power factor", "0.100 - 1.000 (average & per phase)"), ("Frequency", "45 - 60Hz"), ("Load hours", "9999.59 Hrs/Min"), ("Accuracy", "Class 0.5"), ("Supply", "100 to 270V AC (SMPS), 50/60Hz, approx 4VA")),
         features=["kW, kVA, kVAr total & per phase", "Active, apparent & reactive energy", "Load / no-load hours"], apps=["Panel metering", "Energy audits"]),
    dict(name="ACUVAR Power Factor Correction Relay", model="ACUVAR (8, 15, 16 stage)", brand="trinity", category="apfc-controllers", img="t8_5", pdf=("trinity", [8]),
         short="APFC relay with 128x64 LCD, auto CT polarity correction and harmonics up to 15th odd.",
         overview="Trinity ACUVAR power factor correction relay, available in 8, 15 and 16 stage versions.",
         specs=S(("Stages", "8, 15, 16"), ("Display", "128x64 LCD")),
         features=["Bigger PF value display", "1% sensing in FIFO & S FIFO mode", "Lead PF setting in FIFO & S FIFO", "Auto correction of CT polarity", "Auto phase sequence correction voltage", "Auto sensing without capacitor CT", "HT/LT and CT/PT selection", "Up to 15th odd harmonics and THD"], apps=["APFC panels", "HT / LT power factor correction"]),
    dict(name="NEWTON+ PF Controller", model="NEWTON+ (6, 8 stage)", brand="trinity", category="apfc-controllers", img="t8_1", pdf=("trinity", [8]),
         short="96x96 single CT LCD power factor controller with VTHD, ITHD, FIFO / SFIFO and VAR modes.",
         overview="Trinity NEWTON+ compact power factor controller, available in 6 and 8 stage versions.",
         specs=S(("Stages", "6, 8"), ("Type", "Single CT, LCD display"), ("Size", "96x96 mm")),
         features=["Volts, current, capacitor current, PF, VTHD, ITHD", "SFIFO, FIFO & VAR mode site selectable", "Manual mode in programming", "Also available in fast switching model", "Auto correction of CT polarity"], apps=["Small & medium APFC panels"]),
    dict(name="PFC1729 Power Factor Controller", model="PFC1729 (6, 8, 12, 16 stage)", brand="trinity", category="apfc-controllers", img="t8_0", pdf=("trinity", [8]),
         short="144x144 single CT LED power factor controller with normal / fast switching option.",
         overview="Trinity PFC1729 power factor controller with bright 7 segment LED display, available in 6, 8, 12 and 16 stages.",
         specs=S(("Stages", "6, 8, 12, 16"), ("Type", "Single CT, LED display"), ("Size", "144x144x55 mm")),
         features=["Normal / fast switching control option", "Manual bank switching in manual model", "Bright 7 segment LED display", "Alarm / trip indication for under / over compensation and voltage"], apps=["APFC panels", "Industrial plants"]),
]


def trim_image(path: Path) -> bytes:
    im = Image.open(path).convert("RGB")
    bg = Image.new("RGB", im.size, (255, 255, 255))
    bbox = ImageChops.difference(im, bg).point(lambda v: 255 if v > 18 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    im.thumbnail((900, 900), Image.LANCZOS)
    pad = int(max(im.size) * 0.06)
    canvas = Image.new("RGB", (im.width + pad * 2, im.height + pad * 2), (255, 255, 255))
    canvas.paste(im, (pad, pad))
    buf = io.BytesIO()
    canvas.save(buf, "JPEG", quality=88)
    return buf.getvalue()


def page_pdf(brand_key: str, pages: list) -> bytes:
    src = pymupdf.open(PDF[brand_key])
    out = pymupdf.open()
    for n in pages:
        out.insert_pdf(src, from_page=n - 1, to_page=n - 1)
    return out.tobytes(garbage=3, deflate=True)


async def upload(db, data: bytes, kind: str, ext: str, ctype: str, name: str) -> str:
    path = f"{APP_NAME}/{kind}/{uuid.uuid4()}.{ext}"
    res = await asyncio.to_thread(put_object, path, data, ctype)
    await db.files.insert_one({"id": str(uuid.uuid4()), "storage_path": res["path"], "original_filename": name, "content_type": ctype,
                               "size": len(data), "kind": kind, "is_deleted": False, "created_at": now()})
    return res["path"]


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    for name, slug, desc, icon, order in NEW_CATEGORIES:
        await db.categories.update_one({"slug": slug}, {"$setOnInsert": {"id": str(uuid.uuid4()), "name": name, "slug": slug, "description": desc, "icon": icon, "image": "", "order": order, "created_at": now()}}, upsert=True)
    for name, slug, desc in BRANDS:
        await db.brands.update_one({"slug": slug}, {"$setOnInsert": {"id": str(uuid.uuid4()), "name": name, "slug": slug, "description": desc, "logo": "", "created_at": now()}}, upsert=True)
    cats = {c["slug"]: c["name"] for c in await db.categories.find({}, {"_id": 0}).to_list(100)}
    brands = {b["slug"]: b["name"] for b in await db.brands.find({}, {"_id": 0}).to_list(100)}
    for i, p in enumerate(PRODUCTS):
        slug = "-".join("".join(ch if ch.isalnum() else " " for ch in f"{p['name']}".lower()).split())
        if await db.products.find_one({"slug": slug}):
            print("skip", slug)
            continue
        img = await upload(db, trim_image(SRC / "crops" / f"{p['img']}.png"), "image", "jpg", "image/jpeg", f"{p['model']}.jpg")
        sheet = await upload(db, page_pdf(*p["pdf"]), "datasheet", "pdf", "application/pdf", f"{p['model']} datasheet.pdf")
        doc = {"id": str(uuid.uuid4()), "slug": slug, "name": p["name"], "model": p["model"], "brand": p["brand"], "brand_name": brands[p["brand"]],
               "category": p["category"], "category_name": cats[p["category"]], "short_description": p["short"], "overview": p["overview"],
               "specs": p["specs"], "features": p["features"], "applications": p["apps"], "faqs": [], "images": [img], "model_3d": "",
               "viewer_shape": "auto", "datasheet": sheet, "downloads": [], "featured": p.get("featured", False), "in_stock": True,
               "showcase": bool(p.get("showcase")), "showcase_order": p.get("showcase", 99),
               "created_at": now(), "updated_at": now()}
        await db.products.insert_one(doc)
        print("added", slug)


if __name__ == "__main__":
    asyncio.run(main())
