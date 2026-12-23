import re,base64,os
D=os.path.expandvars('/tmp/claude-0/s/140773266189/scratchpad/npm/x/h5p-standalone-3.8.2/package/dist/styles/')
css=open(D+'h5p.css').read()
def r(m):
    u=m.group(1).strip('\'"')
    if u.startswith('data:'):return m.group(0)
    p=os.path.normpath(D+u.split('?')[0].split('#')[0]);ok=os.path.exists(p)
    print(u,ok, os.path.getsize(p) if ok else '')
    if not ok or os.path.getsize(p)>20000:return 'url(data:,)'
    t={'woff2':'font/woff2','woff':'font/woff','svg':'image/svg+xml','gif':'image/gif'}[p.rsplit('.',1)[1]]
    return f'url(data:{t};base64,{base64.b64encode(open(p,"rb").read()).decode()})'
css=re.sub(r'url\(([^)]+)\)',r,css);css=re.sub(r'@import[^;]+;','',css)
open('/home/user/codes/luminade/vendor/h5p-core.css','w').write(css);print(len(css))
