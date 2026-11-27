set -e
cd /home/claude/gen
node compile.mjs /home/claude/build/gamedata.js > /dev/null
node compile_world.mjs /home/claude/build/gamedata.js > /dev/null
cp v1-backup.jsx work.jsx
for p in p1_core p2_loop p3_ui p4_pitch p5_screens p6_league p7_profile p8_reserve p9_euro p10_tactics p11_cups p12_calendar p13_ui p14_3d p15_fm p16_real p16_ui p17_world p17_ui p18_3d p19_hud p20_tactics p21_layout p22_youth p23_youth_ui p24_editor p25_editor_ui p26_u21 p27_world2 p28_czlower p29_attr50 p30_fu p31_retrain p32_autoslow p33_career p34_career_ui; do python3 patch.py work.jsx $p.txt work.jsx > /dev/null || { echo "FAILED $p"; exit 1; }; done
python3 - <<'PY'
s=open('/home/claude/gen/work.jsx').read()
d=open('/home/claude/build/gamedata.js').read()
import sys
sys.path.insert(0, '/home/claude/gen')
from compat_css import build as compat_build
import re
# claude.ai podporuje starší lucide-react: novější názvy ikon nahradit starými (existují ve všech verzích 0.x)
for new, old in {'House': 'Home', 'ChartLine': 'LineChart', 'ChartColumn': 'BarChart3', 'Binoculars': 'Search'}.items():
    s = re.sub(r'\b%s\b' % new, old, s)
css = compat_build(s)
mk = '.fm-root{'
assert s.count(mk) == 1
s = s.replace(mk, '/* Libovolné hodnoty Tailwindu jako čisté CSS (funguje i bez Tailwind kompilátoru) */\n' + css.replace('\\', '\\\\') + '\n' + mk)
marker="} from 'lucide-react';\n"
i=s.index(marker)+len(marker)
s=s[:i]+'\n'+d+s[i:]
s=s.replace('OVR je odhad','CA je herní odhad').replace('OVR','CA')
open('/home/claude/fotbalovy-manazer.jsx','w').write(s)
PY
wc -l /home/claude/fotbalovy-manazer.jsx
