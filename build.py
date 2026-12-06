"""Build PETRONAS_Dashboard_v6.html = src/base_v5.html + src/arbitrage.js (injected before </body>).
Run:  python build.py"""
import pathlib
root = pathlib.Path(__file__).parent
base = (root / 'src' / 'base_v5.html').read_text(encoding='utf-8')
js = (root / 'src' / 'arbitrage.js').read_text(encoding='utf-8')
assert '</script>' not in js, 'arbitrage.js must not contain a closing script tag'
i = base.rfind('</body>')
out = base[:i] + '<script>\n' + js + '\n</script>\n' + base[i:]
out = out.replace('<title>PETRONAS Canadian Supply Workspace</title>', '<title>PETRONAS · Canada–U.S. Heavy Crude Arbitrage</title>', 1)
(root / 'PETRONAS_Dashboard_v6.html').write_text(out, encoding='utf-8')
print('built', len(out), 'bytes')
