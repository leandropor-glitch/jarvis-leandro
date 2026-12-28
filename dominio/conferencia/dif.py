import json,sys
a,b=(json.load(open(x+".json")) for x in sys.argv[1:3])
for f in a:
    if a[f]!=b.get(f):print(f,a[f],b.get(f))
print("iguais",sum(a[f]==b.get(f) for f in a),"de",len(a))
