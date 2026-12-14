import json, struct, numpy as np
def lade(p):
    d=open(p,'rb').read()
    l=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+l])
    off=20+l; bl=struct.unpack('<I',d[off:off+4])[0]; b=d[off+8:off+8+bl]
    return j,b
def quat2mat(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def lokal(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4)
    R=quat2mat(n.get('rotation',[0,0,0,1])); S=np.diag(n.get('scale',[1,1,1]))
    M[:3,:3]=R@S; M[:3,3]=n.get('translation',[0,0,0]); return M
def welt(j):
    nodes=j['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    W={}
    def w(i):
        if i in W: return W[i]
        M=lokal(nodes[i]); 
        if i in par: M=w(par[i])@M
        W[i]=M; return M
    for i in range(len(nodes)): w(i)
    return W,par
def accessor(j,b,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
    ct={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}[a['componentType']]
    n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0)
    arr=np.frombuffer(b,dtype=ct,count=a['count']*n,offset=o)
    stride=bv.get('byteStride')
    if stride and stride!=np.dtype(ct).itemsize*n:
        raw=np.frombuffer(b,dtype=np.uint8,count=a['count']*stride,offset=o).reshape(a['count'],stride)[:,:np.dtype(ct).itemsize*n]
        arr=raw.copy().view(ct)
    return arr.reshape(a['count'],n) if n>1 else arr
