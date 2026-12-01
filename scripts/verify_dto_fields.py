"""Read-only field/type parity check against the selected Java backend checkout."""
from pathlib import Path
import re,json,argparse
p=argparse.ArgumentParser();p.add_argument('--backend',required=True);p.add_argument('--frontend',required=True);a=p.parse_args()
r=Path(a.frontend);backend=Path(a.backend)/'src/main/java/com/alicorp/wms/dto'
manifest=json.loads((r/'docs/dto-audit-manifest.json').read_text())
simple={'Long':'number','Integer':'number','BigDecimal':'number','Boolean':'boolean','String':'string','LocalDateTime':'string','LocalDate':'string','LocalTime':'string'}
errors=[]
listed={entry['java'] for entry in manifest}
actual_dtos={file.stem for file in backend.glob('*.java')}
if listed!=actual_dtos: errors.append('DTO inventory mismatch: '+str(listed^actual_dtos))
for entry in manifest:
 name=entry['java'];java=(backend/(name+'.java')).read_text(encoding='utf-8-sig');ts=(r/entry['file']).read_text(encoding='utf-8-sig')
 match=re.search(r'export interface '+name+r'\s*\{([^}]+)\}',ts)
 if not match:errors.append(name+': missing interface');continue
 java_fields=re.sub(r'@\w+(?:\([^)]*\))?\s*','',java)
 fields=re.findall(r'private\s+([\w.<>]+)\s+(\w+)\s*;',java_fields)
 fields={n:t for t,n in fields}
 actual=dict(re.findall(r'(\w+)\??:\s*([^;]+);',match[1]))
 if set(fields)!=set(actual):errors.append(name+': field mismatch '+str(set(fields)^set(actual)))
 for field,jtype in fields.items():
  nested=jtype[5:-1] if jtype.startswith('List<') else jtype
  nested=nested.rsplit('.',1)[-1]
  expected=simple.get(nested,nested)+('[]' if jtype.startswith('List<') else '')
  raw=actual.get(field,'').replace(' | null','').strip()
  if raw!=expected:errors.append(name+'.'+field+': '+raw+' != '+expected)
print(json.dumps({'dtoCount':len(manifest),'errors':errors},indent=2))
raise SystemExit(bool(errors))


