import os
import re
import xml.etree.ElementTree as ET
from datetime import datetime
import requests
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache
cache = {
    "data": None,
    "last_fetched": None,
    "fetching": False
}

def parse_release_notes(xml_data):
    """
    Parses the Atom feed XML data into a structured list of release items.
    """
    try:
        root = ET.fromstring(xml_data)
    except ET.ParseError as e:
        print(f"XML parse error: {e}")
        return []

    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = root.findall('atom:entry', ns)
    
    parsed_items = []
    
    for entry in entries:
        title = entry.find('atom:title', ns)
        title_text = title.text.strip() if title is not None else "Unknown Date"
        
        updated = entry.find('atom:updated', ns)
        updated_text = updated.text.strip() if updated is not None else ""
        
        link_elem = entry.find('atom:link', ns)
        link_href = link_elem.attrib.get('href', '') if link_elem is not None else ''
        
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ""
        
        # Parse the content into individual updates
        h3_matches = list(re.finditer(r'<h3>(.*?)</h3>', content_html, re.IGNORECASE))
        
        if not h3_matches:
            # If there are no H3 headers, treat the entire content as one update
            parsed_items.append({
                "date": title_text,
                "iso_date": updated_text,
                "link": link_href,
                "type": "Announcement",
                "content": content_html.strip(),
                "id": f"{title_text.replace(' ', '_')}_announcement"
            })
        else:
            for idx, match in enumerate(h3_matches):
                h3_type = match.group(1).strip()
                start = match.end()
                end = h3_matches[idx+1].start() if idx + 1 < len(h3_matches) else len(content_html)
                item_html = content_html[start:end].strip()
                
                # Create a unique ID for indexing and anchor linking
                type_slug = h3_type.lower().replace(" ", "_")
                item_id = f"{title_text.replace(' ', '_')}_{type_slug}_{idx}"
                
                # Build direct link to this specific heading if possible
                # Google Cloud docs use headers as anchors (e.g. #June_15_2026)
                anchor = title_text.replace(' ', '_')
                direct_link = f"https://docs.cloud.google.com/bigquery/docs/release-notes#{anchor}"
                
                parsed_items.append({
                    "date": title_text,
                    "iso_date": updated_text,
                    "link": direct_link,
                    "type": h3_type,
                    "content": item_html,
                    "id": item_id
                })
                
    return parsed_items

def fetch_feed(force_refresh=False):
    """
    Fetches the feed from the URL, using cache if available and not forced to refresh.
    """
    global cache
    
    # Return cache if available and not forced
    if not force_refresh and cache["data"] is not None:
        return cache["data"], cache["last_fetched"], "cache"
        
    try:
        # Fetch the feed
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        parsed_data = parse_release_notes(response.content)
        
        cache["data"] = parsed_data
        cache["last_fetched"] = datetime.now()
        
        return parsed_data, cache["last_fetched"], "live"
    except Exception as e:
        print(f"Error fetching feed: {e}")
        # If live fetch fails, fall back to cache if available
        if cache["data"] is not None:
            return cache["data"], cache["last_fetched"], "fallback"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force = request.args.get('force', 'false').lower() == 'true'
    try:
        data, last_fetched, source = fetch_feed(force_refresh=force)
        
        formatted_time = last_fetched.isoformat() if last_fetched else None
        
        return jsonify({
            "success": True,
            "source": source,
            "last_updated": formatted_time,
            "count": len(data),
            "releases": data
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)
