import json, sys
a, b = (json.load(open(p)) for p in sys.argv[1:3])
bad = [k for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k) and not k.endswith(' guide') and not k.endswith(' TRAINING')]
for k in sorted(set(a) | set(b)):
    if a.get(k) != b.get(k):
        print('DIFFERS', k)
        for x in [l for l in a.get(k, []) if l not in b.get(k, [])]: print('   - ', x)
        for x in [l for l in b.get(k, []) if l not in a.get(k, [])]: print('   + ', x)
print(len(a), 'screens compared; working screens that differ:', len(bad))
sys.exit(1 if bad else 0)
