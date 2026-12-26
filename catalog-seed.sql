-- TECH X catalog seed. Safe additive insert: existing item codes are left untouched.
-- All prices and stock are deliberately 0 until TECH X confirms local price/availability.
-- The storefront renders price 0 as Contact for Price and disables Add to Bag.
-- Product images are locally hosted category placeholders (no manufacturer image reuse).
insert into public.products
  (item_code, name, category, brand, condition, price, stock, description, image_urls, active)
values
  ('CAT-COMP-001','ThinkPad E14 Gen 6 (Intel)','Computer & Laptop','Lenovo','New',0,0,'Business laptop model reference. Confirm exact regional configuration, price and availability with TECH X.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-002','NV3 PCIe 4.0 NVMe SSD','Computer & Laptop','Kingston','New',0,0,'Storage upgrade model reference. Capacity and compatibility must be confirmed before ordering.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-003','K120 USB Keyboard','Computer & Laptop','Logitech','New',0,0,'Wired keyboard model reference. Confirm local availability and price with TECH X.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-004','555 USB-C Hub (8-in-1)','Computer & Laptop','Anker','New',0,0,'USB-C hub model reference. Confirm host compatibility, configuration, price and availability.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-005','65W USB-C AC Adapter','Computer & Laptop','Dell','New',0,0,'USB-C laptop power adapter reference. Confirm connector, compatibility and availability before ordering.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-006','ThinkCentre neo 50q Gen 4 Tiny','Computer & Laptop','Lenovo','New',0,0,'Tiny desktop computer model reference. Confirm exact regional configuration, price and availability.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-007','DDR5 SODIMM Memory Module','Computer & Laptop','Kingston','New',0,0,'Laptop memory inquiry. Capacity, speed and compatibility are not specified; confirm before ordering.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-COMP-008','M90 Wired Mouse','Computer & Laptop','Logitech','New',0,0,'Wired mouse model reference. Confirm local availability and price with TECH X.','{assets/catalog/computer-laptop.svg}',true),
  ('CAT-POS-001','EcoTank L3250','Printer & POS','Epson','New',0,0,'Ink tank multifunction printer model reference. Confirm regional model, included items, price and availability.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-POS-002','TM-T20III Thermal Receipt Printer','Printer & POS','Epson','New',0,0,'Thermal receipt printer model reference. Confirm interface variant, price and current availability with TECH X.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-POS-003','ZD421 Desktop Label Printer','Printer & POS','Zebra','New',0,0,'Desktop label printer model reference. Confirm print method, interface variant, price and availability.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-POS-004','DS2208 Handheld Barcode Scanner','Printer & POS','Zebra','New',0,0,'Corded barcode scanner model reference. Confirm package contents, interface and availability.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-POS-005','80mm Thermal Receipt Paper Roll','Printer & POS','Generic','New',0,0,'Thermal receipt paper listing. Confirm roll dimensions, core and local price before ordering.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-POS-006','POS Cash Drawer','Printer & POS','Generic','New',0,0,'Cash drawer inquiry. Confirm interface, tray layout and compatibility before ordering.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-POS-007','Printer & POS Accessories','Printer & POS','Generic','New',0,0,'Printer accessory inquiry. Confirm device model and required accessory with TECH X.','{assets/catalog/printer-pos.svg}',true),
  ('CAT-3DP-001','A1 mini 3D Printer','3D Printing','Bambu Lab','New',0,0,'Desktop 3D printer model reference. Confirm package/version, price and availability with TECH X.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-002','PLA Basic Filament','3D Printing','Bambu Lab','New',0,0,'PLA filament product reference. Confirm color, spool option, price and availability.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-003','PETG HF Filament','3D Printing','Bambu Lab','New',0,0,'PETG filament product reference. Confirm color, spool option, price and availability.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-004','0.4mm Hotend Assembly','3D Printing','Bambu Lab','New',0,0,'Replacement hotend reference. Confirm exact printer compatibility and assembly variant before ordering.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-005','Textured PEI Plate','3D Printing','Bambu Lab','New',0,0,'Build plate reference. Confirm printer compatibility and plate size with TECH X.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-006','Custom 3D Printed Product','3D Printing','TECH X','Made to order',0,0,'Custom print inquiry. Share the intended design and requirements with TECH X for a quote and feasibility check.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-007','0.4mm Replacement Nozzle','3D Printing','Bambu Lab','New',0,0,'Replacement nozzle reference. Confirm nozzle assembly and printer compatibility before ordering.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-008','Print Removal Scraper','3D Printing','Generic','New',0,0,'Hand tool inquiry for removing prints from a build surface. Confirm tool type and safe use for your plate surface.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-009','Filament Dryer','3D Printing','Generic','New',0,0,'Filament drying accessory inquiry. Exact model, supported spool size and operating requirements are unconfirmed.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-010','Filament Storage Kit','3D Printing','Generic','New',0,0,'Filament storage accessory inquiry. Confirm included bags, seals and desiccant before ordering.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-011','Nozzle Cleaning Kit','3D Printing','Generic','New',0,0,'Nozzle maintenance tool inquiry. Confirm included tools and compatibility with the printer nozzle.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-012','Digital Caliper','3D Printing','Generic','New',0,0,'Measurement tool inquiry for 3D printing workflows. Exact model and measurement range are unconfirmed.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-3DP-013','PTFE Tube & Fitting Kit','3D Printing','Generic','New',0,0,'Printer tubing and fitting accessory inquiry. Confirm tube dimensions and printer compatibility before ordering.','{assets/catalog/3d-printing.svg}',true),
  ('CAT-DIY-001','ESP32-DevKitC V4','Electronics & DIY','Espressif','New',0,0,'ESP32 development board model reference. Confirm exact board/module variant and availability.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-002','UNO R4 WiFi','Electronics & DIY','Arduino','New',0,0,'Microcontroller development board model reference. Confirm price and availability with TECH X.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-003','Pico 2 W','Electronics & DIY','Raspberry Pi','New',0,0,'Wireless microcontroller board model reference. Confirm header variant, price and availability.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-004','Temperature & Humidity Sensor Module','Electronics & DIY','Generic','New',0,0,'Sensor module inquiry. Exact sensor model and interface are not specified; confirm before ordering.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-005','TFT / LCD Display Module','Electronics & DIY','Generic','New',0,0,'Display module inquiry. Screen size, controller and interface are not specified; confirm before ordering.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-006','4-Channel Relay Module','Electronics & DIY','Generic','New',0,0,'Relay module inquiry. Confirm voltage, isolation and control requirements before ordering.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-007','Breadboard & Jumper Wire Kit','Electronics & DIY','Generic','New',0,0,'Prototyping components inquiry. Confirm kit contents and availability with TECH X.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-DIY-008','DIY Electronic Components Kit','Electronics & DIY','Generic','New',0,0,'DIY kit inquiry. Exact components are not specified; confirm kit contents with TECH X.','{assets/catalog/electronics-diy.svg}',true),
  ('CAT-SMART-001','Tapo P110 Smart Plug','Smart Gadgets & Accessories','TP-Link','New',0,0,'Smart plug model reference. Confirm plug type, regional compatibility, price and availability.','{assets/catalog/smart-gadgets.svg}',true),
  ('CAT-SMART-002','Mini DC UPS','Smart Gadgets & Accessories','Generic','New',0,0,'Mini backup power device inquiry. Confirm output voltage, connectors and compatibility before ordering.','{assets/catalog/smart-gadgets.svg}',true),
  ('CAT-SMART-003','USB-C 65W GaN Charger','Smart Gadgets & Accessories','Baseus','New',0,0,'USB-C power accessory inquiry. Exact model and included cable are not specified; confirm before ordering.','{assets/catalog/smart-gadgets.svg}',true),
  ('CAT-SMART-004','USB LED Light','Smart Gadgets & Accessories','Generic','New',0,0,'USB-powered LED accessory inquiry. Confirm connector and configuration with TECH X.','{assets/catalog/smart-gadgets.svg}',true),
  ('CAT-SMART-005','USB-C Charging Cable','Smart Gadgets & Accessories','Generic','New',0,0,'USB accessory inquiry. Confirm connector type, length and power/data requirements before ordering.','{assets/catalog/smart-gadgets.svg}',true)
on conflict (item_code) do nothing;
