import json,os,re,subprocess,sys,concurrent.futures as C
B='/home/user/h5p/bare';os.makedirs(B,exist_ok=True)
MAX=int(sys.argv[1]) if len(sys.argv)>1 else 24
ov={'H5PEditor.InteractiveVideo':'h5p-editor-interactive-video','H5P.MathDisplay':'h5p-math-display','jQuery.ui':'jquery-ui','FontAwesome':'font-awesome','H5P.JoubelUI':'h5p-joubel-ui','H5P.CKEditor':'h5p-ckeditor','H5P.IVHotspot':'h5p-iv-hotspot','H5P.DragNBar':'h5p-drag-n-bar','H5P.DragNDrop':'h5p-drag-n-drop','H5P.DragNResize':'h5p-drag-n-resize','Shepherd':'shepherd','H5P.GoToQuestion':'h5p-go-to-question'}
def cand(n):
    if n in ov: b=[ov[n]]
    else:
        pre,_,x=n.partition('.')
        k=re.sub(r'(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])','-',x).lower()
        b=[('h5p-editor-' if pre=='H5PEditor' else 'h5p-')+k]
        k2=x.lower(); b.append(b[0].rsplit(k,1)[0]+k2)
        if 'dialogcards' in b[0]: b=['h5p-dialogcards']
    return b
def git(*a,d=None,ok=False):
    r=subprocess.run(['git']+(['-C',d] if d else[])+list(a),capture_output=True,text=True,env={**os.environ,'GIT_TERMINAL_PROMPT':'0'})
    return r.stdout if r.returncode==0 else None
def repo(n):
    for c in cand(n):
        d=f'{B}/{c}.git'
        if os.path.isdir(d): return d
        if git('clone','-q','--bare','--filter=blob:none','https://github.com/h5p/'+c,d) is not None: return d
    return None
def best(n):
    d=repo(n)
    if not d: return n,None
    # every commit that touched library.json, reachable from tags or master
    refs=[r for r in git('for-each-ref','--sort=-creatordate','--format=%(refname)','refs/tags',d=d).split() if re.search(r'tags/v?\d+\.\d+\.\d+$',r)][:60]
    out=[]
    for r in refs:
        s=git('show',r+':library.json',d=d)
        if not s: continue
        try:j=json.loads(s)
        except: continue
        api=(j.get('coreApi') or {}).get('minorVersion',0)
        if int(api)<=MAX: out.append(((int(j['majorVersion']),int(j['minorVersion']),int(j['patchVersion'])),r,int(api),j))
    out.sort(key=lambda x:x[0],reverse=True)
    return n,(d,out)
roots=['H5P.InteractiveBook','H5P.InteractiveVideo','H5P.QuestionSet','H5P.Dialogcards','H5P.ImageHotspots','H5P.Image','H5P.Video','H5P.AdvancedText','H5P.Text','H5P.Accordion','H5P.Table','H5P.Nil','H5P.GoToQuestion','H5P.MultiChoice','H5P.TrueFalse','H5P.Blanks','H5P.Column','H5P.IVHotspot']
info={};sel={};todo={(r,None) for r in roots}
ex=C.ThreadPoolExecutor(10)
while todo:
    names={n for n,_ in todo if n not in info}
    for n,v in ex.map(best,names): info[n]=v; print(n,'NOREPO' if v is None else [ '%d.%d.%d'%x[0]+'@%d'%x[2] for x in v[1][:3]],flush=True)
    nxt=set()
    for n,m in todo:
        if info[n] is None: continue
        o=[x for x in info[n][1] if m is None or x[0][:2]==m]
        if not o: print('  !! no',n,m); continue
        x=o[0]; k=(n,)+x[0][:2]
        if k in sel: continue
        sel[k]=(info[n][0],x[1],x[2],x[0])
        for t in('preloadedDependencies','dynamicDependencies','editorDependencies'):
            for q in x[3].get(t,[]): nxt.add((q['machineName'],(int(q['majorVersion']),int(q['minorVersion']))))
    todo=nxt
json.dump([dict(name=k[0],v=v[3],repo=v[0],ref=v[1],api=v[2]) for k,v in sorted(sel.items())],open('/tmp/claude-0/s/140773266189/scratchpad/legacy.json','w'),indent=1)
print(len(sel))
