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
    path = [cycle[0][0], *(end for _, end in cycle)] if cycle else order
    return dict(pairs=pairs, path=path, conflict=bool(cycle), edges=[
        dict(start=a, end=b, ids=ids, conflict=(a, b) in cycle)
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
