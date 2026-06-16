# BigQuery Release Insights

A premium, modern web dashboard to search, filter, and track Google BigQuery releases and updates. Powered by a lightweight **Python Flask** backend and a custom, high-fidelity **Vanilla HTML/CSS/JS** frontend.

## Features

- **Dynamic Feed Parser**: Connects to the official Google Cloud BigQuery RSS/Atom Feed, parsing updates in real-time.
- **Header Parsing**: Splits entries grouped by date into individual update cards based on their category headers (`<h3>`).
- **Intellectual Caching**: Implements an in-memory caching mechanism that serves instant results.
- **Manual Hard Refresh**: Provides a button to forcefully clear the cache and fetch fresh data on-demand (shows spin animation).
- **Interactive Stats Panel**: Visual metrics displaying counts of Features, Changes, and Issues. Clicking on any stat filters the feed to that category.
- **Category-specific Badges & Borders**: Visual cues highlighting different update types (Feature, Change, Deprecated, Issue, Fixed, Announcement).
- **Advanced Real-time Search**: Instant keyword search highlighting matched text without rebuilding the DOM unnecessarily.
- **Premium Aesthetics**: High-end glassmorphic UI, responsive layouts, glowing background elements, custom scrollbar, and modern typography (Outfit + Inter).
- **Double Theme Support**: Seamless Light and Dark mode toggle with preference persistence in `localStorage`.
- **Bookmark & Share Anchors**: Each update card includes a quick-share button to grab the direct URL to that specific release heading in the Google documentation.
- **Skeleton Shimmer Loaders**: Elegant placeholders while fetching data instead of generic spinners.
- **SEO Best Practices**: Proper metadata, hierarchical headings, and HTML5 semantic structure.

## Folder Structure

```
agy-cli-projects/
├── .venv/                      # Python virtual environment
├── app.py                      # Flask backend (caching + XML parsing)
├── templates/
│   └── index.html              # Main dashboard template
└── static/
    ├── css/
    │   └── styles.css          # Vanilla CSS styling with dual themes & animations
    └── js/
        └── app.js              # Vanilla JS controller (state, search, filtering)
```

## Setup & Running Instructions

1. **Activate Virtual Environment**:
   - On Windows (PowerShell):
     ```powershell
     .venv\Scripts\Activate.ps1
     ```
   - On Linux/macOS:
     ```bash
     source .venv/bin/activate
     ```

2. **Install Dependencies** (if running elsewhere):
   ```bash
   pip install Flask requests
   ```

3. **Start the Flask Server**:
   ```bash
   python app.py
   ```

4. **Access the Dashboard**:
   Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your web browser.
