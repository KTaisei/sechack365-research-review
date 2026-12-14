"""Create a common, black-text letter of thanks for research cooperation."""
from pathlib import Path
from xml.sax.saxutils import escape
import argparse

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from pypdf import PdfReader

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--name', required=True, help='Signature as it should appear in the PDF')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = root / 'output/pdf/research_cooperation_thanks.pdf'
output.parent.mkdir(parents=True, exist_ok=True)

pdfmetrics.registerFont(TTFont('Japanese', '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'))
base = dict(fontName='Japanese', textColor=colors.black, wordWrap='CJK')
title = ParagraphStyle('title', **base, fontSize=19, leading=29, alignment=TA_CENTER)
body = ParagraphStyle('body', **base, fontSize=11, leading=23, firstLineIndent=11, spaceAfter=15)
signature = ParagraphStyle('signature', **base, fontSize=12, leading=24, alignment=TA_RIGHT)
paragraphs = [
    'このたびは、ご多忙のところ、SecHack365で取り組んでいる研究の評価にご協力いただき、誠にありがとうございます。',
    '本研究では、学習者が学びたい内容に応じてナレッジグラフを生成し、理解度の把握と学習プランの作成・見直しを通じて、一人ひとりの学習を支援するシステムの開発に取り組んでおります。',
    'ナレッジグラフに含まれる概念や前提関係の正確さ、学習プランの有用性、LLMに直接生成させたグラフとの比較について、専門的なお立場からご意見をいただけることは、研究を進めるうえで大変貴重な機会と考えております。',
    'お寄せいただくご意見やご指摘を真摯に受け止め、システムの改善と、研究内容および評価方法の検討に活かしてまいります。',
    '貴重なお時間を割いて本研究にご協力くださることに、心より御礼申し上げます。',
]

doc = SimpleDocTemplate(str(output), pagesize=A4, leftMargin=60, rightMargin=60,
                        topMargin=76, bottomMargin=65,
                        title='研究へのご協力に対する御礼', author=args.name,
                        subject='研究評価へのご協力に対する謝辞')
story = [Paragraph('研究へのご協力に対する御礼', title), Spacer(1, 35)]
story.extend(Paragraph(escape(text), body) for text in paragraphs)
story.extend([Spacer(1, 18), Paragraph(escape(args.name), signature)])
doc.build(story)

reader = PdfReader(output)
assert len(reader.pages) == 1
assert args.name in reader.pages[0].extract_text()
print(output)
