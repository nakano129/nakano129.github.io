from pathlib import Path
from collections import deque
import math,random,json,re
R=random.Random(197603)

def adj(n):
 return [tuple(v for v in (i-n if i>=n else -1,i+n if i<n*(n-1) else -1,i-1 if i%n else -1,i+1 if i%n<n-1 else -1) if v>=0) for i in range(n*n)]

def canonical(n,s,g,b):
 variants=[]
 for mirror in (0,1):
  for rot in range(4):
   def xf(i):
    x,y=i%n,i//n
    if mirror:x=n-1-x
    for j in range(rot):x,y=n-1-y,x
    return y*n+x
   a,z=sorted((xf(s),xf(g)))
   variants.append((a,z,tuple(sorted(map(xf,b)))))
 return (n,min(variants))

def full_walk(n,moves):
 path=[r*n+c for r in range(n) for c in (range(n) if r%2==0 else range(n-1,-1,-1))]
 for _ in range(n*n*4):
  if R.randrange(2):path.reverse()
  i=path.index(R.choice(moves[path[0]]))
  if i>1:path[:i]=reversed(path[:i])
 return path

def inspect(p,moves):
 allowed=set(p); g=p[-1]; s=p[0]
 legal={u:tuple(x for x in moves[u] if x in allowed) for u in allowed}
 traps=branches=0
 for i,u in enumerate(p[:-1]):
  choices=allowed.intersection(legal[u]); branches+=len(choices)-1
  for wrong in choices-{p[i+1]}:
   pending=allowed-{u,wrong}
   if wrong==g and pending or any(sum(x in pending or x==wrong for x in legal[v])<(1 if v==g else 2) for v in pending):
    traps+=1
  allowed.remove(u)
 remaining=set(p[1:]); loops=solutions=0
 def walk(u):
  nonlocal loops,solutions
  if loops>=15000 or solutions>=32:return
  loops+=1
  if not remaining:
   solutions+=int(u==g);return
  if any(sum(x in remaining or x==u for x in legal[v])<(1 if v==g else 2) for v in remaining):return
  for v in legal[u]:
   if v in remaining and (v!=g or len(remaining)==1):
    remaining.remove(v);walk(v);remaining.add(v)
 walk(s)
 load=len(p)*.65+branches*.72+traps*.5+math.log1p(loops)*1.5-math.log1p(solutions)*.5
 return dict(cells=len(p),branches=branches,traps=traps,dfs=loops,solutions=solutions,capped=loops>=15000 or solutions>=32,difficulty=round(load,2))

def generate():
 groups=[(3,[0,1,2,3,4]),(4,[0]),(4,[1,2,3,4]),(5,[2,3,4,5]),(5,[1,2,3,4]),(6,[3,4,5,6]),(6,[1,2,3,4]),(7,[3,4,5,6])]
 used=set(); courses=[]; metrics=[]
 for group,(n,holes) in enumerate(groups):
  moves=adj(n); pool={}
  for _ in range(360 if n<6 else 160):
   p=full_walk(n,moves); trim=R.choice(holes); start=R.randrange(trim+1); p=p[start:start+n*n-trim]
   if group in (6,7):
    detour=len(p)-1-(abs(p[0]%n-p[-1]%n)+abs(p[0]//n-p[-1]//n))
    if detour<len(p)*.68:continue
   b=sorted(set(range(n*n))-set(p)); k=canonical(n,p[0],p[-1],b)
   if k in pool or k in used:continue
   pool[k]=(p,b,inspect(p,moves))
  ranked=sorted(pool,key=lambda k:pool[k][2]['difficulty'])
  assert len(ranked)>=10,(group,len(ranked))
  f=0 if group<4 else (.50 if group in (4,6,7) else .30)
  a=int((len(ranked)-10)*f); z=len(ranked)-(1 if group not in (0,3,5) else int(.15*(len(ranked)-10)))-1
  z=max(z,a+9)
  picks=[ranked[round(a+i*(z-a)/9)] for i in range(10)]
  assert len(set(picks))==10
  for k in picks:
   p,b,m=pool[k]; i=len(courses)+1
   courses.append(dict(id=i,n=n,s=p[0],g=p[-1],b=b,path=p))
   metrics.append(dict(id=i,**m)); used.add(k)
 return courses,metrics

def validate(courses):
 assert len(courses)==80; keys=set()
 for expected,c in enumerate(courses,1):
  n,s,g,b,p=(c[k] for k in ('n','s','g','b','path'))
  assert c['id']==expected and n==[3,4,4,5,5,6,6,7][(expected-1)//10]
  nodes=set(range(n*n))-set(b); moves=adj(n)
  assert len(set(b))==len(b) and set(b)<=set(range(n*n))
  assert len(p)==len(nodes) and set(p)==nodes and p[0]==s and p[-1]==g
  assert all(v in moves[u] for u,v in zip(p,p[1:]))
  seen={s}; queue=deque([s])
  while queue:
   q=queue.popleft()
   for t in moves[q]:
    if t in nodes and t not in seen:seen.add(t);queue.append(t)
  assert seen==nodes
  k=canonical(n,s,g,b); assert k not in keys;keys.add(k)
 return len(keys)

if __name__=='__main__':
 here=Path(__file__).resolve().parent
 levels,metrics=generate()
 code='window.STROKE_LEVELS = [\n'+',\n'.join(json.dumps(c,separators=(',',':')) for c in levels)+'\n];\n'
 assert validate(json.loads(code.split('=',1)[1].strip().rstrip(';')))==80
 (here/'levels.js').write_text(code)
 report={'count':80,'unique_up_to_rotation_reflection_and_endpoint_reverse':80,'verified_hamiltonian_witnesses':80,'all_connected':True,'difficulty_note':'Heuristic; branch/trap counts on witness, pruned DFS capped at 15000 calls or 32 solutions; 0 with capped=true is unknown, witness is independently checked.', 'metrics':metrics}
 (here/'level-validation.json').write_text(json.dumps(report,indent=2)+'\n')
 (here/'level-validation.md').write_text("# 開発時の問題検証\n\n80コースすべてで、始点から終点まで全通過対象マスを重複なしで通過する経路を確認しました。マスの連結性は別途幅優先探索で検査し、回転・反転・始終点逆転による重複はありません。難しさの推定には、通過マス数、解答例上の分岐・袋小路につながる選択、枝刈り付き深さ優先探索の呼び出し数と解数を使用しました。探索上限は15,000呼び出しまたは32解で、難しさの数値は児童の試遊成績ではありません。\n")
 print("80 connected, valid, distinct courses")
