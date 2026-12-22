"""Checks every website in badge-sites.json and records what it finds. Run it, then publish the file.
Add a client by adding:  "their-id": { "domain": "example.com" }   (only with their agreement: the list is public)"""
import datetime, json, pathlib, socket, ssl, urllib.request

FILE = pathlib.Path(__file__).resolve().parent.parent / 'badge-sites.json'
AGENT = {'User-Agent': 'site-check'}

def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=20) as r:
        return r.status, r.geturl()

def cert_expiry(domain):                      # raises if the certificate is invalid
    with socket.create_connection((domain, 443), timeout=20) as raw:
        with ssl.create_default_context().wrap_socket(raw, server_hostname=domain) as s:
            end = ssl.cert_time_to_seconds(s.getpeercert()['notAfter'])
    return datetime.datetime.fromtimestamp(end, datetime.timezone.utc).isoformat(timespec='seconds')

sites = json.loads(FILE.read_text(encoding='utf-8'))
for key, site in sites.items():
    result = {'domain': site['domain'], 'online': False, 'certExpires': None, 'redirects': False}
    try: result['online'] = fetch(f"https://{site['domain']}/")[0] == 200
    except Exception as e: print(key, 'not reachable:', e)
    try: result['certExpires'] = cert_expiry(site['domain'])
    except Exception as e: print(key, 'certificate problem:', e)
    try: result['redirects'] = fetch(f"http://{site['domain']}/")[1].startswith('https://')
    except Exception: pass
    result['ok'] = bool(result['online'] and result['certExpires'] and result['redirects'])
    result['checkedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    if 'owasp' in site: result['owasp'] = site['owasp']     # recorded by hand after a real test
    sites[key] = result
    print(key, 'PASS' if result['ok'] else 'FAIL', result)
FILE.write_text(json.dumps(sites, indent=2) + '\n', encoding='utf-8')
