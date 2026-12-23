import zlib,struct,math
def chunk(t,b):
 return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
def png(size):
 pts=[(105,329),(164,170),(201,292),(308,162),(263,321),(304,301)]
 def segment(a,b):
  x,y=a;u,v=b[0]-x,b[1]-y
  def test(i,j):
   t=max(0,min(1,((i-x)*u+(j-y)*v)/(u*u+v*v)))
   return (i-x-t*u)**2+(j-y-t*v)**2<=17**2
  return test
 lines=[segment(a,b) for a,b in zip(pts,pts[1:])]
 def color(i,j):
  if (i-373)**2+(j-308)**2<30**2:return (255,84,54)
  if 80<i<335 and 138<j<350 and any(f(i,j) for f in lines):return (255,248,226)
  return (9,48,43)
 data=bytearray()
 for y in range(size):
  data.append(0)
  for x in range(size):
   pixels=[color((x+i)*512/size,(y+j)*512/size) for i in (.25,.75) for j in (.25,.75)]
   data.extend(sum(c)//4 for c in zip(*pixels))
 open('max-%s.png'%size,'wb').write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b''))
for n in [180,192,512]:png(n)
