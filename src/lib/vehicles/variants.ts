export type VehicleVariant = {
  name: string;
  price: number | null;
  engine: string | null;
  transmission: string | null;
};

// Reference variants and MSRP from Toyota Negros Occidental (toyotanegrosoccidental.com.ph/vehicles).
export const toyotaVariantCatalog: Record<string, VehicleVariant[]> = {
  "alphard": [
    {
      "name": "2.5 HEV CVT",
      "price": 4691000,
      "engine": "Hybrid, 4-cylinder, In-Line, 16-valve DOHC, Chain Drive (with Dual VWT-i)",
      "transmission": null
    }
  ],
  "ativ": [
    {
      "name": "1.3 E M/T",
      "price": 916000,
      "engine": "1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-i",
      "transmission": "5-speed MT"
    },
    {
      "name": "1.3 E CVT",
      "price": 980000,
      "engine": "1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-i",
      "transmission": "CVT"
    },
    {
      "name": "1.5 G CVT",
      "price": 1069000,
      "engine": "4-Cylinder, In-line, 16-Valve, Dual VVT-i",
      "transmission": "CVT"
    },
    {
      "name": "1.5 HEV CVT",
      "price": 1208000,
      "engine": "Hybrid, 4-Cylinder, In-line, 16-Valve, Dual VVT-i",
      "transmission": "CVT"
    }
  ],
  "avanza": [
    {
      "name": "1.3 J M/T",
      "price": 844000,
      "engine": "1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I",
      "transmission": "5-speed MT"
    },
    {
      "name": "1.3 E M/T",
      "price": 959000,
      "engine": "1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I",
      "transmission": "5-speed MT"
    },
    {
      "name": "1.3 E CVT",
      "price": 1016000,
      "engine": "1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I",
      "transmission": "CVT"
    },
    {
      "name": "1.5 G CVT",
      "price": 1071000,
      "engine": "2NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I",
      "transmission": "CVT"
    }
  ],
  "camry": [
    {
      "name": "2.5 V HEV CVT",
      "price": 2677000,
      "engine": "A25A-FXS: In-Line 4, 16-valve DOHC,Chain Drive, Hybrid",
      "transmission": null
    }
  ],
  "coaster": [
    {
      "name": "29-Seater",
      "price": 4306000,
      "engine": "Engine Type 4-cylinder, In-Line, 16-valve OHV, Gear Drive",
      "transmission": null
    }
  ],
  "commuter-deluxe": [
    {
      "name": "2.8L Deluxe Cargo",
      "price": 1686000,
      "engine": null,
      "transmission": null
    },
    {
      "name": "2.8L Diesel M/T",
      "price": 1952000,
      "engine": "1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)",
      "transmission": null
    }
  ],
  "corolla-altis": [
    {
      "name": "1.8 E CVT",
      "price": 1213000,
      "engine": "2ZR-FE: In-Line 4, 16 Valve DOHC, Chain Drive with Dual VVT-I",
      "transmission": null
    },
    {
      "name": "1.8 E HEV CVT",
      "price": 1504000,
      "engine": "2ZR-FXE: In-Line 4, 16-Valve DOHC, Chain Drive with Dual VVT-I, Hybrid",
      "transmission": null
    },
    {
      "name": "1.8 G HEV CVT",
      "price": 1617000,
      "engine": "2ZR-FXE: In-Line 4, 16-Valve DOHC, Chain Drive with Dual VVT-I, Hybrid",
      "transmission": null
    },
    {
      "name": "1.8 GR-S HEV CVT",
      "price": 1771000,
      "engine": "2ZR-FXE: In-Line 4, 16-Valve DOHC, Chain Drive with Dual VVT-I, Hybrid",
      "transmission": null
    }
  ],
  "corolla-cross": [
    {
      "name": "1.8 G HEV CVT",
      "price": 1514000,
      "engine": "Hybrid, 4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive with VVT-i",
      "transmission": null
    },
    {
      "name": "1.8 V HEV CVT",
      "price": 1810000,
      "engine": "Hybrid, 4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive with VVT-i",
      "transmission": null
    },
    {
      "name": "1.8 GR-S HEV",
      "price": 1947000,
      "engine": "Hybrid, 4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive with VVT-i",
      "transmission": null
    }
  ],
  "fortuner": [
    {
      "name": "2.4 G 4x2 M/T",
      "price": 1775000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "2.4 G 4x2 A/T",
      "price": 1867000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "2.4 V 4x2 A/T",
      "price": 2000000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "2.8 Q 4x2 A/T",
      "price": 2200000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "2.8 LTD 4x2 A/T",
      "price": 2406000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "2.8 LTD 4x4 A/T",
      "price": 2569000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "GR-S 4x4 A/T",
      "price": 2656000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    }
  ],
  "fortuner-gr-s": [
    {
      "name": "4x4 2.8 A/T",
      "price": 2650000,
      "engine": null,
      "transmission": null
    }
  ],
  "gl-grandia": [
    {
      "name": "2.8 Diesel M/T",
      "price": 2417000,
      "engine": "1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)",
      "transmission": "6-Speed Manual"
    },
    {
      "name": "2.8 Diesel A/T",
      "price": 2481000,
      "engine": "1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)",
      "transmission": "6-Speed Automatic"
    }
  ],
  "gl-grandia-tourer": [
    {
      "name": "2.8 Diesel A/T",
      "price": 2649000,
      "engine": "1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)",
      "transmission": "6-Speed Automatic"
    }
  ],
  "gr-86": [
    {
      "name": "2.4 M/T",
      "price": 2736000,
      "engine": "FA24 4-Cylinders, Horizontally-Opposed, DOHC, 16-Valve",
      "transmission": "6MT with 2 Drive Modes (Normal, Track)"
    },
    {
      "name": "2.4 A/T",
      "price": 2871000,
      "engine": "FA24 4-Cylinders, Horizontally-Opposed, DOHC, 16-Valve",
      "transmission": "6AT with 4 Drive Modes (Normal, Sport, Snow, Track)"
    }
  ],
  "gr-supra": [
    {
      "name": "3.0L A/T",
      "price": 5652000,
      "engine": "6-cylinder, In-Line, 24-Valve DOHC, chain drive, with VVT (IN/EX)",
      "transmission": "8-Speed AT"
    },
    {
      "name": "3.0L M/T",
      "price": 5652000,
      "engine": "6-cylinder, In-Line, 24-Valve DOHC, chain drive, with VVT (IN/EX)",
      "transmission": "6 -Speed MT w/ IMT"
    }
  ],
  "gr-yaris": [
    {
      "name": "1.6L Turbo M/T",
      "price": 3391000,
      "engine": "G16E-GTS: In-line 3-cylinder, DOHC 4-Valve Roller-Rocker, Turbocharged",
      "transmission": "6-Speed M/T"
    },
    {
      "name": "1.6L Turbo A/T",
      "price": 3570000,
      "engine": "G16E-GTS: In-line 3-cylinder, DOHC 4-Valve Roller-Rocker, Turbocharged",
      "transmission": "8-Speed A/T"
    }
  ],
  "hiace": [
    {
      "name": "Cargo",
      "price": 1249000,
      "engine": "1KD-FTV 4 Cylinders, L Type with 16-Valve DOHC",
      "transmission": null
    },
    {
      "name": "Commuter",
      "price": 1534000,
      "engine": "1KD-FTV 4 Cylinders, L Type with 16-Valve DOHC",
      "transmission": null
    },
    {
      "name": "Ambulance",
      "price": 1578000,
      "engine": "1KD-FTV 4 Cylinders, L Type with 16-Valve DOHC",
      "transmission": null
    }
  ],
  "hilux": [
    {
      "name": "2.4 E 4x2 M/T",
      "price": 1582000,
      "engine": "2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed MT"
    },
    {
      "name": "2.4 G 4x2 M/T",
      "price": 1649000,
      "engine": "2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    },
    {
      "name": "2.4 E 4x2 A/T",
      "price": 1662000,
      "engine": "2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed AT"
    },
    {
      "name": "2.4 G 4x2 A/T",
      "price": 1740000,
      "engine": "2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed AT"
    },
    {
      "name": "2.4 CONQUEST 4x2 A/T",
      "price": 1960000,
      "engine": "2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed AT"
    },
    {
      "name": "2.8 CONQUEST 4x4 M/T",
      "price": 2308000,
      "engine": "2.8L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed MT w/ IMT"
    },
    {
      "name": "2.8 CONQUEST 4x4 A/T",
      "price": 2364000,
      "engine": "2.8L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed AT"
    },
    {
      "name": "2.8 GR-S 4x4 A/T",
      "price": 2480000,
      "engine": "2.8L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": null
    }
  ],
  "hilux-fleet": [
    {
      "name": "2.4 Cab & Chassis 4x2 M/T",
      "price": 891000,
      "engine": "2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler.",
      "transmission": "5-Speed M/T"
    },
    {
      "name": "2.4 Cargo 4x2 M/T",
      "price": 1007000,
      "engine": "2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "5-Speed MT"
    },
    {
      "name": "2.4 J 4X2 M/T",
      "price": 1098000,
      "engine": "2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "5-Speed M/T"
    },
    {
      "name": "2.4 FX w/ Rear Aircon 4x2 M/T",
      "price": 1130000,
      "engine": "2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "5-Speed M/T"
    },
    {
      "name": "2.4 J 4x4 M/T",
      "price": 1320000,
      "engine": "2GD-FTV (High), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler",
      "transmission": "6-Speed M/T"
    }
  ],
  "innova": [
    {
      "name": "2.8L J DSL M/T",
      "price": 1267000,
      "engine": "4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 5-speed M/T",
      "transmission": null
    },
    {
      "name": "2.8 XE A/T",
      "price": 1381000,
      "engine": "4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T",
      "transmission": null
    },
    {
      "name": "2.8L E DSL A/T",
      "price": 1535000,
      "engine": "4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T",
      "transmission": null
    },
    {
      "name": "2.8L G DSL M/T",
      "price": 1619000,
      "engine": "4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 5-speed M/T",
      "transmission": null
    },
    {
      "name": "2.8L G DSL A/T",
      "price": 1689000,
      "engine": "4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T",
      "transmission": null
    },
    {
      "name": "2.8L V DSL A/T",
      "price": 1829000,
      "engine": "4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T",
      "transmission": null
    }
  ],
  "land-cruiser": [
    {
      "name": "3.3 V6 ZX A/T",
      "price": 5773000,
      "engine": "6-Cylinder V type, 24-Valve DOHC, Chain Drive, Twin Turbo w/ 10-speed A/T, Diesel",
      "transmission": null
    },
    {
      "name": "LC300 3.5 V6 ZX HEV",
      "price": 6945000,
      "engine": "V35A-FTS, 6-Cylinder V type, 24-Valve DOHC, Chain Drive, Twin Turbo, 1-Motor Hybrid",
      "transmission": null
    }
  ],
  "land-cruiser-prado": [
    {
      "name": "2.4 Turbo A/T",
      "price": 4806000,
      "engine": "4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive, Turbo Engine w/ 8-speed A/T, Gasoline",
      "transmission": null
    }
  ],
  "lite-ace": [
    {
      "name": "Dropside",
      "price": 651000,
      "engine": "2NR-VE 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i",
      "transmission": "5-Speed MT"
    },
    {
      "name": "Cargo",
      "price": 705000,
      "engine": "2NR-VE, 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i, 98 PS at 6,000 RPM, 5-Speed MT",
      "transmission": null
    },
    {
      "name": "Panel Van",
      "price": 706000,
      "engine": "2NR-VE 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i",
      "transmission": "5-Speed MT"
    },
    {
      "name": "FX",
      "price": 758000,
      "engine": "2NR-VE 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i",
      "transmission": null
    },
    {
      "name": "Patrol Vehicle",
      "price": 826000,
      "engine": "2NR-VE 4-Cylinder, In-line, 16-Valve DOHC, with Dual VVT-i",
      "transmission": null
    },
    {
      "name": "Patient Transport Vehicle",
      "price": 951000,
      "engine": "2NR-VE 4-Cylinder, In-line, 16-Valve DOHC, with Dual VVT-i",
      "transmission": null
    },
    {
      "name": "MPUV Class 1",
      "price": 1004000,
      "engine": null,
      "transmission": null
    }
  ],
  "raize": [
    {
      "name": "1.2 E M/T",
      "price": 757000,
      "engine": "WA-VE 3-Cylinder, In-line, 12-Valve DOHC with Dual VVT-i",
      "transmission": "5-speed MT"
    },
    {
      "name": "1.2 E CVT",
      "price": 847000,
      "engine": "3 cylinders, Inline, 12-valve DOHC with Dual VVT-i w/ CVT",
      "transmission": null
    },
    {
      "name": "1.2 G CVT",
      "price": 942000,
      "engine": "3 cylinders, Inline, 12-valve DOHC with Dual VVT-i w/ CVT",
      "transmission": null
    },
    {
      "name": "1.0 Turbo CVT",
      "price": 1074000,
      "engine": "Turbo Charged, 3 cylinders, Inline, 12-valve DOHC VVT-i w/ CVT",
      "transmission": null
    }
  ],
  "rav4": [
    {
      "name": "2.5 Adventure HEV CVT",
      "price": 2183000,
      "engine": "16-Valve DOHC, 4 Cylinders, In-line type, with VVT-iE and VVT-I, Hybrid w/ e-CVT, gasoline",
      "transmission": null
    },
    {
      "name": "2.5 Limited HEV CVT",
      "price": 2514000,
      "engine": "16-Valve DOHC, 4 Cylinders, In-line type, with VVT-iE and VVT-I, Hybrid w/ e-CVT, gasoline",
      "transmission": null
    }
  ],
  "rush": [
    {
      "name": "1.5 G GR-S A/T",
      "price": 1208000,
      "engine": "4 Cylinder, In-line, 16-Valve DOHC with Dual VVT-I w/ 4-speed A/T",
      "transmission": null
    }
  ],
  "super-grandia": [
    {
      "name": "2.8 A/T (Leather)",
      "price": 3080000,
      "engine": "4 Cylinder In-line Type DOHC, 16-Valve w/ 6-Speed A/T",
      "transmission": null
    },
    {
      "name": "Elite 2.8 A/T",
      "price": 3464000,
      "engine": "4 Cylinder In-line Type DOHC, 16-Valve w/ 6-Speed A/T",
      "transmission": null
    }
  ],
  "tamaraw": [
    {
      "name": "2.4 Dropside DSL M/T",
      "price": 937000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    },
    {
      "name": "2.0 Utility Van Gas M/T",
      "price": 1025000,
      "engine": "1TR-FE 4-Cylinder, In-line, 16-Valve DOHC",
      "transmission": "5MT"
    },
    {
      "name": "2.4 Aluminum Cargo DSL M/T",
      "price": 1041000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    },
    {
      "name": "2.4 GL Dropside DSL A/T",
      "price": 1075000,
      "engine": "2GD-FTV",
      "transmission": "6AT"
    },
    {
      "name": "2.4 GL Aluminum Cargo Diesel A/T",
      "price": 1167000,
      "engine": "2GD-FTV",
      "transmission": "6AT"
    },
    {
      "name": "2.4 Patrol Car DSL M/T",
      "price": 1169000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    },
    {
      "name": "2.4 Utility Van DSL M/T",
      "price": 1199000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    },
    {
      "name": "2.4 Telco Van DSL M/T",
      "price": 1206000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    },
    {
      "name": "2.4 Ambulance DSL M/T",
      "price": 1356000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    },
    {
      "name": "2.4 GL Utility Van DSL A/T",
      "price": 1359000,
      "engine": "2GD-FTV",
      "transmission": "6AT"
    },
    {
      "name": "2.4 Ref Van DSL M/T",
      "price": 1589000,
      "engine": "2GD-FTV",
      "transmission": "5MT"
    }
  ],
  "veloz": [
    {
      "name": "1.5 E CVT",
      "price": 1104000,
      "engine": "2NR-V 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT",
      "transmission": null
    },
    {
      "name": "1.5 G CVT",
      "price": 1237000,
      "engine": "2NR-V 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT",
      "transmission": null
    },
    {
      "name": "1.5 V CVT",
      "price": 1277000,
      "engine": "2NR-V 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT",
      "transmission": null
    }
  ],
  "vios": [
    {
      "name": "1.3 J M/T",
      "price": 738000,
      "engine": "Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI",
      "transmission": "5-Speed M/T"
    },
    {
      "name": "1.3 XE CVT",
      "price": 780000,
      "engine": "Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI",
      "transmission": "CVT"
    },
    {
      "name": "1.3 XLE M/T",
      "price": 868000,
      "engine": "Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI",
      "transmission": "5-Speed M/T"
    },
    {
      "name": "1.3 XLE CVT",
      "price": 908000,
      "engine": "Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI",
      "transmission": "CVT"
    }
  ],
  "wigo": [
    {
      "name": "J M/T",
      "price": 615000,
      "engine": "1KR-VE 3-cylinder, In-Line, 12-valve DOHC",
      "transmission": "5-speed MT"
    },
    {
      "name": "E CVT",
      "price": 690000,
      "engine": "1KR-VE 3-cylinder, In-Line, 12-valve DOHC",
      "transmission": "CVT"
    },
    {
      "name": "G CVT",
      "price": 735000,
      "engine": "1KR-VE 3-cylinder, In-Line, 12-valve DOHC",
      "transmission": "CVT"
    }
  ],
  "yaris-cross": [
    {
      "name": "1.5 G CVT",
      "price": 1210000,
      "engine": "2NR-VE 4-Cylinder, In-Line, 16-Valve, Dual VVT-i",
      "transmission": "CVT"
    },
    {
      "name": "1.5 V CVT",
      "price": 1318000,
      "engine": "2NR-VE 4-Cylinder, In-Line, 16-Valve, Dual VVT-i",
      "transmission": "CVT"
    },
    {
      "name": "1.5 S HEV CVT",
      "price": 1610000,
      "engine": "Hybrid 4-cylinder, In-Line, 16-Valve, Dual VVT-i",
      "transmission": null
    },
    {
      "name": "1.5 SE HEV CVT",
      "price": 1690000,
      "engine": "Hybrid 4-cylinder, In-Line, 16-Valve, Dual VVT-i",
      "transmission": null
    }
  ],
  "zenix": [
    {
      "name": "2.0 V CVT",
      "price": 1676000,
      "engine": "M20A-FKS 4-cylinder, In-Line, 16-Valve DOHC; Chain Drive (with Dual VVT-i)",
      "transmission": null
    },
    {
      "name": "2.0 Q HEV CVT",
      "price": 2006000,
      "engine": "M20A-FXS Hybrid; 4-cylinder, In-Line, 16-Valve DOHC; Chain Drive (with Dual VVT-i)",
      "transmission": null
    }
  ]
};
