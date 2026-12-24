"""Refresh the bundled public topic index before release."""
from pathlib import Path
import json, html, re, urllib.request, urllib.parse, xml.etree.ElementTree as ET

topics = ['Nutrition','Exercise and Physical Fitness','Mental Health','Sleep','Heart Health','Medicine Safety','Diabetes']
rows = {}
for topic in topics:
    query = urllib.parse.urlencode(dict(db='healthTopics',term='medicines' if topic=='Medicine Safety' else topic,retmax=6))
    with urllib.request.urlopen('https://wsearch.nlm.nih.gov/ws/query?'+query,timeout=30) as response:
        for item in ET.parse(response).iter('document'):
            url = item.attrib['url']
            title = html.unescape(re.sub('<[^>]+>', '', item.findtext("content[@name='title']")))
            if url.startswith('https://medlineplus.gov/'):
                rows.setdefault(url, dict(topic=topic,title=title,url=url))
Path(__file__).resolve().parents[1].joinpath('src/topics.json').write_text(json.dumps(list(rows.values()),indent=2), encoding='utf8')

