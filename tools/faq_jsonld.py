# Rebuilds the FAQPage JSON-LD in faq.html from the visible <h3> questions and the <p> answers under them.
# Usage: py tools/faq_jsonld.py docs/faq.html
import sys, re, json, html, pathlib
from html.parser import HTMLParser
p = pathlib.Path(sys.argv[1]); s = p.read_text(encoding="utf-8")
main = s[re.search(r"<main[ >]", s).start():s.index("</main>")]
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.items=[]; s.cur=None; s.tag=None; s.buf=""
    def handle_starttag(s, t, a):
        if t in ("h3","p","h2"): s.tag=t; s.buf=""
    def handle_endtag(s, t):
        if t==s.tag:
            txt=re.sub(r"\s+"," ",s.buf).strip()
            if t=="h3": s.items.append([txt,[]])
            elif t=="h2": s.items.append(None)
            elif t=="p" and s.items and s.items[-1] is not None: s.items[-1][1].append(txt)
            s.tag=None
    def handle_data(s, d):
        if s.tag: s.buf+=d
pp=P(); pp.feed(main)
qa=[i for i in pp.items if i and i[1]]
ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
  {"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":" ".join(a)}} for q,a in qa]}
block='<script type="application/ld+json">\n'+json.dumps(ld,ensure_ascii=False,indent=1).replace("</","<\\/")+'\n</script>\n'
s=re.sub(r'<script type="application/ld\+json">.*?</script>\n','',s,flags=re.S)
s=s.replace("</head>", block+"</head>",1)
p.write_text(s,encoding="utf-8",newline="\n"); print(len(qa),"questions")
