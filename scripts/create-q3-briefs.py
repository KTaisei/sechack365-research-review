"""Generate anonymous, one-page explanations for the existing question-3 materials."""
from pathlib import Path
import shutil
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output' / 'pdf'
FONT_PATH = Path('/System/Library/Fonts/Supplemental/Arial Unicode.ttf')
pdfmetrics.registerFont(TTFont('Japanese', str(FONT_PATH)))
pdfmetrics.registerFontFamily('Japanese', normal='Japanese', bold='Japanese', italic='Japanese', boldItalic='Japanese')
BLUE = colors.HexColor('#0017c1')
INK = colors.HexColor('#1a1a1c')
SUB = colors.HexColor('#505054')
LINE = colors.HexColor('#949497')
PALE = colors.HexColor('#eef2ff')
W = A4[0] - 88
styles = {
    'body': ParagraphStyle('body', fontName='Japanese', fontSize=10.5, leading=17.5, textColor=INK, wordWrap='CJK', spaceAfter=6),
    'small': ParagraphStyle('small', fontName='Japanese', fontSize=9, leading=14, textColor=SUB, wordWrap='CJK'),
    'title': ParagraphStyle('title', fontName='Japanese', fontSize=20, leading=29, textColor=INK, wordWrap='CJK'),
    'subject': ParagraphStyle('subject', fontName='Japanese', fontSize=17, leading=25, textColor=BLUE, wordWrap='CJK'),
    'section': ParagraphStyle('section', fontName='Japanese', fontSize=12.5, leading=20, textColor=BLUE, wordWrap='CJK', spaceBefore=13, spaceAfter=7),
    'chip': ParagraphStyle('chip', fontName='Japanese', fontSize=10.5, leading=16, alignment=1, textColor=BLUE, wordWrap='CJK'),
}

def para(text, style='body'):
    return Paragraph(text, styles[style])

def section(number, title, paragraphs):
    return [KeepTogether([para(f'{number:02d}  {title}', 'section'), para(paragraphs[0])])] + [para(t) for t in paragraphs[1:]]

profiles = [
    {
        'filename': 'q3_comparison_calculus.pdf',
        'folder': 'review-5e43e44d4c9b',
        'subject': '微分のナレッジグラフ',
        'scope': '対象分野：数学　／　対象単元：微分',
        'sections': [
            ('この題材を選んだ理由', [
                '対象とする分野・単元について事前の指定がなかったため、「微分」を題材としてナレッジグラフを生成しました。質問3では、微分に関する概念と、概念どうしの前提関係を表したグラフを比較していただきます。',
            ]),
            ('比較する資料', [
                '「質問3用」フォルダにある、独自システムで生成したグラフと、LLM（Claude・Gemini）に直接生成させたグラフが比較対象です。いずれも微分を対象としています。具体的な概念の範囲や粒度は、各グラフをご確認ください。',
            ]),
            ('ご確認いただきたい点', [
                '概念の正確さ、不足・過剰、前提関係と矢印の向き、概念の粒度、図の読みやすさ、学習の流れや復習への使いやすさについて、方式による違いと判断理由をお聞かせください。',
                '全体の優劣だけでなく、観点ごとの長所・短所や、比較に追加すべき基準もご記入ください。',
            ]),
        ],
    },
    {
        'filename': 'q3_comparison_inclined_plane.pdf',
        'folder': 'review-e43db5601dd8',
        'subject': '摩擦のある斜面上の物体の運動',
        'scope': '対象分野：物理・力学　／　対象：静止の判断と、滑り出した後の加速度',
        'goal': '摩擦のある斜面に置いた物体が、静止したままか、滑り出すかを判断し、滑り出した後の加速度をニュートンの運動方程式から求められるようになりたい。',
        'sections': [
            ('生成時に設定した学習目標', [
                '上記の学習目標をもとにナレッジグラフを生成しました。「静止したままか、滑り出すかを判断すること」と「滑り出した後の加速度を求めること」の両方を対象としています。',
            ]),
            ('比較する資料', [
                '「質問3用」フォルダにある、独自システムで生成したグラフと、LLM（Claude・Gemini）に直接生成させたグラフが比較対象です。同じ学習目標に対する、概念の整理と前提関係の違いをご確認ください。',
            ]),
            ('ご確認いただきたい点', [
                '静止の判断と、滑り出した後の運動が区別されているか、摩擦や力の関係、ニュートンの運動方程式などの概念が学習目標に沿って整理されているかをご確認ください。',
                '概念・前提関係の正確さに加え、判断に必要な知識の抜け、学ぶ順序、図の読みやすさ、学習への使いやすさと、その判断理由をお聞かせください。',
            ]),
        ],
    },
    {
        'filename': 'q3_comparison_design_and_calculus.pdf',
        'folder': 'review-11b12c957e51',
        'subject': '設計工学と、補足の微分',
        'scope': '主な題材：設計工学　／　補足の題材：数学の微分',
        'sections': [
            ('2つの題材を添付した理由', [
                '専門領域との関連を考慮し、主な題材として設計工学のナレッジグラフを生成しました。ただし、「設計工学」という対象は範囲が広く、抽象的になりすぎて比較・評価しにくい可能性があると考えました。',
                'そのため、より具体的な単元での比較もできるよう、補足の題材として微分のナレッジグラフも添付しています。',
            ]),
            ('比較する資料と、比較の単位', [
                '「質問3用」の「設計工学」フォルダと「微分」フォルダに、それぞれ独自システム・Claude・Geminiによるグラフをまとめています。',
                '設計工学と微分は別の題材です。分野をまたいで優劣を付けるのではなく、設計工学の中で各方式を比較し、微分の中でも各方式を比較してください。',
            ]),
            ('ご確認いただきたい点', [
                '概念と前提関係の正確さ、不足・過剰、抽象度・粒度、読みやすさ、学習への使いやすさについて、各方式の長所・短所と判断理由をお聞かせください。',
                '設計工学の対象範囲が広すぎる場合は、比較しやすい分野・単元への絞り方や、適切な評価基準についてもご意見をいただけますと幸いです。',
            ]),
        ],
    },
]

def decorate(c, doc):
    c.setTitle('質問3 比較対象の説明 - ' + doc.topic)
    c.setAuthor('SecHack365')
    c.setSubject('ナレッジグラフ比較評価の対象分野・単元と資料の位置づけ')
    c.setCreator('SecHack365 review materials')
    c.setStrokeColor(BLUE)
    c.setLineWidth(3)
    c.line(44, A4[1] - 36, A4[0] - 44, A4[1] - 36)
    c.setFont('Japanese', 9)
    c.setFillColor(SUB)
    c.drawString(44, A4[1] - 55, 'SecHack365  /  ナレッジグラフ比較評価')
    c.setStrokeColor(LINE)
    c.setLineWidth(.5)
    c.line(44, 49, A4[0] - 44, 49)
    c.setFont('Japanese', 8)
    c.drawString(44, 33, '質問3の比較対象と資料の位置づけ')
    c.drawRightString(A4[0] - 44, 33, f'{doc.page} / 1')

OUT.mkdir(parents=True, exist_ok=True)
for profile in profiles:
    path = OUT / profile['filename']
    doc = SimpleDocTemplate(str(path), pagesize=A4, rightMargin=44, leftMargin=44, topMargin=77, bottomMargin=66)
    doc.topic = profile['subject']
    story = [para('質問3：比較対象の分野・単元', 'title'), Spacer(1, 15)]
    band = Table([[para(profile['subject'], 'subject')], [para(profile['scope'], 'small')]], colWidths=[W])
    band.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),PALE),('LINEBEFORE',(0,0),(0,-1),3,BLUE),('LEFTPADDING',(0,0),(-1,-1),14),('RIGHTPADDING',(0,0),(-1,-1),14),('TOPPADDING',(0,0),(-1,0),12),('BOTTOMPADDING',(0,-1),(-1,-1),12)]))
    story.extend([band, Spacer(1, 12)])
    if profile.get('goal'):
        story.extend([para('学習したいこと', 'small'), para('「' + profile['goal'] + '」'), Spacer(1, 2)])
    for number, (title, paragraphs) in enumerate(profile['sections'], 1):
        story.extend(section(number, title, paragraphs))
    story.append(Spacer(1, 14))
    chips = Table([[para('独自システム', 'chip'), para('Claudeの直接生成', 'chip'), para('Geminiの直接生成', 'chip')]], colWidths=[W/3]*3)
    chips.setStyle(TableStyle([('BOX',(0,0),(-1,-1),.6,LINE),('INNERGRID',(0,0),(-1,-1),.6,LINE),('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#f5f5f7')),('TOPPADDING',(0,0),(-1,-1),9),('BOTTOMPADDING',(0,0),(-1,-1),9)]))
    story.extend([chips, Spacer(1, 12), para('本書は質問3の比較対象を説明する資料です。質問1・質問2の対象を変更するものではありません。回答はサイトの「質問3」の評価メモへご記入ください。', 'small')])
    doc.build(story, onFirstPage=decorate, onLaterPages=decorate)
    reader = PdfReader(path)
    assert len(reader.pages) == 1, f'Expected one page: {profile["filename"]}'
    text = reader.pages[0].extract_text()
    assert profile['subject'] in text
    target = ROOT / 'materials' / profile['folder'] / '質問3用' / '00_比較対象の説明.pdf'
    assert target.parent.is_dir()
    shutil.copyfile(path, target)
    print(f'Generated {profile["filename"]}: A4, 1 page; registered in question-3 folder.')
