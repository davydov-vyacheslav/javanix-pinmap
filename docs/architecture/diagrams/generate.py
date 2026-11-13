import os
import sys
from xml.sax.saxutils import quoteattr

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

FONT = 'fontFamily=Helvetica;'
BOX = 'rounded=1;whiteSpace=wrap;html=1;arcSize=8;' + FONT
ST = {
    'person': BOX + 'arcSize=20;fillColor=#08427B;strokeColor=#073B6F;fontColor=#ffffff;',
    'system': BOX + 'fillColor=#1168BD;strokeColor=#0B4884;fontColor=#ffffff;',
    'container': BOX + 'fillColor=#438DD5;strokeColor=#3C7FC0;fontColor=#ffffff;',
    'component': BOX + 'fillColor=#85BBF0;strokeColor=#5D82A8;fontColor=#000000;',
    'external': BOX + 'fillColor=#999999;strokeColor=#8A8A8A;fontColor=#ffffff;',
    'db': 'shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=15;'
          'fillColor=#438DD5;strokeColor=#3C7FC0;fontColor=#ffffff;' + FONT,
    'boundary': 'rounded=1;whiteSpace=wrap;html=1;fillColor=none;strokeColor=default;dashed=1;'
                'dashPattern=8 8;verticalAlign=top;align=right;spacingRight=12;spacingTop=4;fontSize=12;' + FONT,
    'screen': BOX + 'fillColor=#dae8fc;strokeColor=#6c8ebf;fontColor=#000000;',
    'entry': BOX + 'fillColor=#fff2cc;strokeColor=#d6b656;fontColor=#000000;',
    'table': 'rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacingLeft=8;'
             'fillColor=default;strokeColor=default;fontColor=default;' + FONT,
    'note': 'text;html=1;whiteSpace=wrap;align=left;verticalAlign=top;fontSize=11;' + FONT,
}


def lbl(name, tech='', desc=''):
    s = f'<b>{name}</b>'
    if tech:
        s += f'<br><i>[{tech}]</i>'
    if desc:
        s += f'<br><br>{desc}'
    return s


class Page:
    def __init__(self, name):
        self.name = name
        self.cells = []
        self.n = 100

    def node(self, key, label, x, y, w, h, style):
        self.cells.append(
            f'<mxCell id="{key}" value={quoteattr(label)} style="{style}" vertex="1" parent="1">'
            f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')

    def edge(self, src, tgt, label='', dashed=False, extra='', points=None):
        self.n += 1
        geo = '<mxGeometry relative="1" as="geometry"/>'
        if points:
            geo = ('<mxGeometry relative="1" as="geometry"><Array as="points">'
                   + ''.join(f'<mxPoint x="{x}" y="{y}"/>' for x, y in points) + '</Array></mxGeometry>')
        st = ('edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;fontSize=11;'
              'strokeColor=default;fontColor=default;labelBackgroundColor=default;' + FONT + ('dashed=1;' if dashed else '') + extra)
        self.cells.append(
            f'<mxCell id="e{self.n}" value={quoteattr(label)} style="{st}" edge="1" parent="1" '
            f'source="{src}" target="{tgt}">{geo}</mxCell>')

    def xml(self, idx):
        return (f'<diagram id="p{idx}" name={quoteattr(self.name)}>'
                '<mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" '
                'arrows="1" fold="1" page="1" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0">'
                '<root><mxCell id="0"/><mxCell id="1" parent="0"/>' + ''.join(self.cells) +
                '</root></mxGraphModel></diagram>')


def save(fn, pages):
    body = ''.join(p.xml(i) for i, p in enumerate(pages))
    with open(os.path.join(OUT, fn), 'w') as f:
        f.write('<mxfile host="app.diagrams.net">' + body + '</mxfile>')


# ---------------------------------------------------------------- C4
c1 = Page('C1 System context')
c1.node('trav', lbl('Traveler', 'Person', 'Records trips as a tree of pins, clones and shares projects'), 80, 40, 240, 120, ST['person'])
c1.node('view', lbl('Viewer', 'Person', 'Opens a shared read-only project through an anonymous link'), 400, 40, 240, 120, ST['person'])
c1.node('sys', lbl('Pin-map', 'Software system', 'Offline-capable travel graph on a map'), 240, 300, 260, 130, ST['system'])
c1.node('gh', lbl('GitHub', 'External system', 'OAuth identity provider'), 700, 260, 220, 100, ST['external'])
c1.node('gg', lbl('Google', 'External system', 'OAuth identity provider'), 700, 420, 220, 100, ST['external'])
c1.edge('trav', 'sys', 'Creates, edits, clones and shares projects', extra='exitX=0.5;exitY=1;entryX=0.25;entryY=0;')
c1.edge('view', 'sys', 'Views a shared project', extra='exitX=0.5;exitY=1;entryX=0.75;entryY=0;')
c1.edge('sys', 'gh', 'Signs users in [OAuth2]')
c1.edge('sys', 'gg', 'Signs users in [OAuth2]')

c2 = Page('C2 Containers')
c2.node('trav', lbl('Traveler', 'Person'), 80, 10, 200, 100, ST['person'])
c2.node('view', lbl('Viewer', 'Person', 'Anonymous link'), 340, 10, 200, 100, ST['person'])
c2.node('b', '<b>Pin-map</b> [Software system]', 40, 140, 960, 540, ST['boundary'])
c2.node('web', lbl('Web App', 'React, Vite, MapLibre GL', 'Offline-capable PWA, IndexedDB outbox'), 70, 200, 230, 140, ST['container'])
c2.node('px', lbl('Reverse proxy', 'nginx or Caddy', '/api and SPA to the app, /tiles from storage'), 370, 200, 220, 140, ST['container'])
c2.node('app', lbl('Pin-map App', 'Java 25, Spring Boot', 'Monolith: auth, geo and pins APIs. Serves the SPA.'), 680, 200, 260, 140, ST['container'])
c2.node('pg', lbl('PostgreSQL', 'Database', 'Schemas: auth, pins, geo'), 700, 480, 200, 130, ST['db'])
c2.node('obj', lbl('Object storage', 'SeaweedFS S3 or filesystem', 'PMTiles'), 380, 480, 200, 130, ST['db'])
c2.node('gh', lbl('GitHub', 'External system'), 1100, 190, 200, 90, ST['external'])
c2.node('gg', lbl('Google', 'External system'), 1100, 330, 200, 90, ST['external'])
c2.edge('trav', 'web', 'Uses [HTTPS]', extra='exitX=0.5;exitY=1;entryX=0.25;entryY=0;')
c2.edge('view', 'web', 'Opens link [HTTPS]', extra='exitX=0.5;exitY=1;entryX=0.75;entryY=0;')
c2.edge('web', 'px', 'Requests [HTTPS]')
c2.edge('px', 'app', '/api and SPA [HTTP]')
c2.edge('px', 'obj', '/tiles, anonymous read [S3 / FS]')
c2.node('imp', 'PMTiles and GeoNames are loaded by import scripts (ops tooling), not by the app.', 60, 560, 260, 70, ST['note'])
c2.edge('app', 'pg', 'Reads and writes [JDBC]')
c2.edge('app', 'gh', 'OAuth2')
c2.edge('app', 'gg', 'OAuth2')

c3 = Page('C3 App components')
c3.node('web', lbl('Web App', 'Container'), 20, 330, 180, 110, ST['container'])
c3.node('b', '<b>Pin-map App</b> [Container: Java 25, Spring Boot]', 240, 40, 720, 700, ST['boundary'])
c3.node('map', lbl('geo', 'Module', 'City search and city index'), 300, 100, 220, 110, ST['component'])
c3.node('pins', lbl('pins', 'Module', 'Projects, pin tree, clone, share. Modulith: project, pin, sharing'), 300, 330, 220, 110, ST['component'])
c3.node('auth', lbl('auth', 'Module', 'OAuth login, users, sessions, issues the JWT'), 300, 560, 220, 110, ST['component'])
c3.node('rule', 'Rule: modules never depend on each other. They share only the JWT claims (the user id is sub).', 620, 580, 320, 70, ST['note'])
c3.node('pg', lbl('PostgreSQL', 'Database'), 1100, 330, 180, 110, ST['db'])
c3.node('tilesnote', 'Tiles are served by the reverse proxy straight from storage, not by this container.', 1060, 120, 260, 70, ST['note'])
c3.node('gh', lbl('GitHub', 'External'), 300, 790, 180, 80, ST['external'])
c3.node('gg', lbl('Google', 'External'), 560, 790, 180, 80, ST['external'])
c3.edge('web', 'map', 'REST: city search', extra='exitX=1;exitY=0.2;entryX=0;entryY=0.5;')
c3.edge('web', 'pins', 'REST: projects, sharing', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.5;')
c3.edge('web', 'auth', 'REST: login, session', extra='exitX=1;exitY=0.8;entryX=0;entryY=0.5;')
c3.edge('b', 'pg', 'JDBC: schemas auth, pins, geo', extra='exitX=1;exitY=0.45;entryX=0;entryY=0.5;')
c3.edge('auth', 'gh', 'OAuth2')
c3.edge('auth', 'gg', 'OAuth2', extra='exitX=0.9;exitY=1;entryX=0.5;entryY=0;')
save('c4.drawio', [c1, c2, c3])

# ---------------------------------------------------------------- deployment modes
mono = Page('Monolith (phase 1)')
mono.node('br', lbl('Browser', 'PWA'), 20, 270, 130, 90, ST['person'])
mono.node('px', lbl('Reverse proxy', 'nginx or Caddy', '/api and SPA to app, /tiles to storage'), 200, 230, 190, 150, ST['container'])
mono.node('b', '<b>Pin-map App</b> [one JVM, <i>app</i> build]', 440, 60, 580, 560, ST['boundary'])
mono.node('web', lbl('Static SPA', 'served by app'), 480, 110, 500, 70, ST['component'])
mono.node('auth', lbl('auth'), 470, 250, 140, 80, ST['component'])
mono.node('pins', lbl('pins'), 640, 250, 140, 80, ST['component'])
mono.node('map', lbl('geo'), 860, 250, 140, 80, ST['component'])
mono.node('note', 'The modules do not call each other. They share only the JWT claims.', 470, 440, 320, 60, ST['note'])
mono.node('pg', lbl('PostgreSQL', 'one database', 'schemas auth, pins, geo'), 1100, 230, 200, 130, ST['db'])
mono.node('obj', lbl('Object storage', 'S3 or filesystem', 'PMTiles'), 1100, 450, 200, 120, ST['db'])
mono.edge('br', 'px', 'HTTPS')
mono.edge('px', 'web', '/ and /api', extra='exitX=1;exitY=0.2;entryX=0;entryY=0.5;')
mono.edge('px', 'obj', '/tiles/*, anonymous read, no Java', dashed=True, extra='exitX=0.5;exitY=1;entryX=0.5;entryY=1;', points=[(295, 680), (1200, 680)])
mono.edge('b', 'pg', 'JDBC', extra='exitX=1;exitY=0.35;entryX=0;entryY=0.5;')
mono.node('imp', 'PMTiles and GeoNames are loaded by import scripts (ops tooling), not by the app.', 1100, 590, 260, 50, ST['note'])

micro = Page('Microservices (phase 2)')
micro.node('br', lbl('Browser', 'PWA'), 20, 330, 140, 100, ST['person'])
micro.node('ing', lbl('Reverse proxy / ingress', 'path routing', '/auth, /geo, /projects, /shared, /tiles'), 240, 290, 200, 160, ST['container'])
micro.node('web', lbl('Web', 'static, nginx'), 240, 110, 200, 80, ST['container'])
micro.node('as', lbl('auth-app', 'Spring Boot', 'auth'), 560, 60, 240, 110, ST['container'])
micro.node('ms', lbl('geo-app', 'Spring Boot', 'geo'), 560, 270, 240, 110, ST['container'])
micro.node('ps', lbl('pins-app', 'Spring Boot', 'pins'), 560, 520, 240, 110, ST['container'])
micro.node('adb', lbl('auth DB', 'PostgreSQL'), 920, 60, 160, 110, ST['db'])
micro.node('mdb', lbl('geo DB', 'PostgreSQL'), 920, 240, 160, 110, ST['db'])
micro.node('pdb', lbl('pins DB', 'PostgreSQL'), 920, 520, 160, 110, ST['db'])
micro.node('obj', lbl('Object storage', 'S3 or filesystem', 'PMTiles'), 1180, 270, 180, 110, ST['db'])
micro.node('note', 'Modules do not call each other: identity is the JWT claim sub, validated by each app. Every module has its own database.', 20, 540, 200, 110, ST['note'])
micro.edge('br', 'ing', 'HTTPS')
micro.edge('ing', 'web', '/')
micro.edge('ing', 'as', '/auth', extra='exitX=1;exitY=0.15;entryX=0;entryY=0.5;')
micro.edge('ing', 'ms', '/geo', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.5;')
micro.edge('ing', 'ps', '/projects, /shared', extra='exitX=1;exitY=0.85;entryX=0;entryY=0.5;')
micro.edge('ing', 'obj', '/tiles, no Java', dashed=True, extra='exitX=0.5;exitY=1;entryX=0.7;entryY=1;', points=[(340, 700), (1306, 700)])
micro.edge('as', 'adb', 'JDBC')
micro.edge('ms', 'mdb', 'JDBC', extra='exitX=1;exitY=0.3;entryX=0;entryY=0.5;')
micro.edge('ps', 'pdb', 'JDBC')
micro.node('imp', 'PMTiles and GeoNames are loaded by import scripts (ops tooling), not by the app.', 1180, 420, 190, 70, ST['note'])
save('deployment-modes.drawio', [mono, micro])

print('ok')
