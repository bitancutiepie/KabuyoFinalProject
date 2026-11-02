# KaBuyo — Automotive Marketplace

KaBuyo is an automotive marketplace web application designed with modern web aesthetics, featuring 16 pixel-accurate interface layouts converted directly from the official Figma Dev Mode designs.

---

## Folder Structure

```text
KabuyoFinalProject/
├── public/                     # Frontend client interface (1:1 Figma Dev Mode parity)
│   ├── index.html              # Landing / Home page
│   ├── index-signed-in.html    # Home page (signed-in state)
│   ├── cars.html               # Inventory catalog with comparison drawer
│   ├── car-details.html        # Vehicle detail showroom & technical specifications
│   ├── compare.html            # 4-stage vehicle comparison matrix & telemetry
│   ├── loan-calculator.html    # Bento loan calculator & amortization donut chart
│   ├── reserve.html            # Vehicle reservation form
│   ├── reservation-confirmation.html # Reservation confirmed status screen
│   ├── test-drive.html         # Test drive booking form
│   ├── booking-confirmation.html # Booking confirmed status screen
│   ├── sell.html               # Vehicle trade-in / appraisal intake
│   ├── signin.html             # Customer sign-in portal
│   ├── signup.html             # Customer registration portal
│   ├── contact.html            # Customer concierge & support
│   ├── account-required.html   # Authentication gate screen
│   ├── 404.html                # Error screen
│   ├── css/
│   │   └── styles.css          # Design system tokens, layouts, responsive styles
│   ├── js/
│   │   └── main.js             # Visual UI interactions (theme & modal toggles)
│   └── assets/                 # Vehicle photography, badges, and background vectors
├── docs/                       # Project documentation & requirements
│   └── CARabao_ WebDev Final Proj.md
└── README.md                   # Project documentation
```

---

## Design System & Layout Highlights

- **Visual Fidelity**: 1:1 parity with the Figma design file (`CarBuyo`).
- **Responsive Layout**: Fluid CSS Grid and Flexbox layouts designed for desktop, tablet, and mobile.
- **Assets**: High-resolution vehicle photography, inspection stamps, and vectors directly integrated into `public/assets/`.
- **Ready for Developers**: Clean HTML markup with descriptive IDs and classes ready for database integration, state management, and backend API routing.
