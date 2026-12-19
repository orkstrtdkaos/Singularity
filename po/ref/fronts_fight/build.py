# Builds index.html from template.html and engine.js. Run: python3 po/ref/fronts_fight/build.py
import pathlib; h = pathlib.Path(__file__).parent
eng = (h / "engine.js").read_text().split('if (typeof module')[0]
(h / "index.html").write_text((h / "template.html").read_text().replace("<script>/*ENGINE*/</script>", "<script>\n" + eng + "</script>"))
print("index.html", (h / "index.html").stat().st_size, "bytes")
