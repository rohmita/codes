import re,sys,json,os,urllib.request as U,urllib.parse as P,concurrent.futures as F
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow as pa
import shapely.wkb
R='2026-12-16.0'; B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
X0,Y0,X1,Y1=107.595,-6.930,107.628,-6.880
px=os.environ['HTTPS_PROXY']
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=px,tls_ca_file_path='/root/.ccr/ca-bundle.crt') if 1 else 0
def files(t):
    tok='';o=[]
    while 1:
        x=U.urlopen(B+'?list-type=2&prefix='+P.quote(f'release/{R}/{t}/')+(('&continuation-token='+P.quote(tok,safe='')) if tok else '')).read().decode()
        o+=re.findall('<Key>([^<]*parquet)',x); m=re.search('<NextContinuationToken>([^<]*)',x)
        if not m: return o
        tok=m[1]
def one(k,cols):
    f=pq.ParquetFile(s3.open_input_file('overturemaps-us-west-2/'+k)); md=f.metadata
    names={md.schema.column(i).path:i for i in range(md.num_columns)}
    g=[]
    for r in range(md.num_row_groups):
        s=lambda n:md.row_group(r).column(names['bbox.'+n]).statistics
        if s('xmin').min<=X1 and s('xmax').max>=X0 and s('ymin').min<=Y1 and s('ymax').max>=Y0: g.append(r)
    out=[]
    for r in g:
        t=f.read_row_group(r,columns=[c for c in cols if c in f.schema_arrow.names]+['bbox'])
        b=t['bbox'].combine_chunks(); a=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),X1),pc.greater_equal(b.field('xmax'),X0)),pc.and_(pc.less_equal(b.field('ymin'),Y1),pc.greater_equal(b.field('ymax'),Y0)))
        out+=t.filter(a).to_pylist()
    return out
J={'segment':('theme=transportation/type=segment',['id','geometry','subtype','class','subclass','names','road_flags','level_rules','access_restrictions','width_rules','rail_flags']),
'building':('theme=buildings/type=building',['geometry','names','height','num_floors','class','subtype','roof_shape']),
'land_use':('theme=base/type=land_use',['geometry','names','class','subtype']),
'water':('theme=base/type=water',['geometry','names','class','subtype']),
'place':('theme=places/type=place',['geometry','names','categories','confidence']),
'land':('theme=base/type=land',['geometry','names','class','subtype'])}
for n in sys.argv[1:]:
    t,c=J[n]; fl=files(t); print(n,len(fl),flush=True)
    with F.ThreadPoolExecutor(24) as e: rs=[y for x in e.map(lambda k:one(k,c),fl) for y in x]
    for r in rs: r['geometry']=shapely.wkb.loads(r['geometry']).__geo_interface__; r.pop('bbox')
    json.dump(rs,open(f'data/{n}.json','w'),default=str); print(n,len(rs),flush=True)
