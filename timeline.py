import networkx as nx

def inspect_order(pairs):
    graph = nx.DiGraph()
    for source, (earlier, later) in pairs.items():
        if not earlier.strip() or not later.strip() or earlier.strip().casefold() == later.strip().casefold():
            raise ValueError("Check the two event identities")
        if not graph.has_edge(earlier, later):
            graph.add_edge(earlier, later, sources=[])
        graph[earlier][later]["sources"].append(source)
    try:
        return graph, nx.find_cycle(graph), []
    except nx.NetworkXNoCycle:
        return graph, [], list(nx.topological_sort(graph))


def describe(pairs):
    graph, cycle, order = inspect_order(pairs)
    # Bounded by the eight approved pairs allowed per review.
    loops = []
    if cycle:
        rank = {name: i for i, name in enumerate(graph)}
        for nodes in nx.simple_cycles(graph):
            first = min(range(len(nodes)), key=lambda i: rank[nodes[i]])
            loops.append(nodes[first:] + nodes[:first+1])
        loops.sort(key=lambda loop: list(map(rank.get, loop)))
    involved = {edge for loop in loops for edge in zip(loop, loop[1:])}
    path = loops[0] if loops else order
    # A topological sort can arbitrarily interleave unrelated events.
    partial_order = any(not graph.has_edge(a, b) for a, b in zip(order, order[1:]))
    return dict(pairs=pairs, path=path, loops=loops, partialOrder=partial_order, conflict=bool(cycle), edges=[
        dict(start=a, end=b, ids=ids, conflict=(a,b) in involved)
        for a, b, ids in graph.edges(data="sources")
    ])


def analyze(pairs):
    # Precompute single changes so the reviewer can switch scenarios offline.
    result = {"review": describe(pairs)}
    names = [event for pair in pairs.values() for event in pair]
    for source, pair in pairs.items():
        result[f"exclude:{source}"] = describe({k: v for k, v in pairs.items() if k != source})
        for i, action in enumerate(("earlier", "later")):
            name = pair[i]
            if names.count(name) < 2:
                continue
            prefix = name
            while f"{prefix} 1" in names or f"{prefix} 2" in names:
                prefix += " ·"
            changed = {
                key: [event if event != name else f"{prefix} {2 if key == source else 1}"
                      for event in events]
                for key, events in pairs.items()
            }
            result[f"{action}:{source}"] = describe(changed)
    return result
