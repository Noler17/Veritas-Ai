"""Run from the repository root with python -m unittest discover -s tests -p check_orders.py."""

import unittest
from itertools import combinations, permutations

from timeline import analyze


def valid_order(order, pairs):
    positions = {name: index for index, name in enumerate(order)}
    return all(positions[early] < positions[late] for early, late in pairs)


class CheckOrders(unittest.TestCase):
    def test_every_order_over_four_events(self):
        cases = results = 0
        for count in range(1, 6):
            for edges in combinations(permutations("ABCD", 2), count):
                cases += 1
                pairs = {f"S{i}": pair for i, pair in enumerate(edges, start=1)}
                for scenario, state in analyze(pairs).items():
                    results += 1
                    relations = [tuple(pair) for pair in state["pairs"].values()]
                    names = {event for pair in relations for event in pair}
                    possible = any(valid_order(order, relations) for order in permutations(names))
                    self.assertEqual(state["conflict"], not possible, (edges, scenario))
                    for edge in state["edges"]:
                        # An arrow is cyclic exactly when its destination can reach its source.
                        reachable = {edge["end"]}
                        for _ in names:
                            reachable.update(b for a,b in relations if a in reachable)
                        self.assertEqual(edge["conflict"], edge["start"] in reachable)
                    path = state["path"]
                    if possible:
                        self.assertCountEqual(path, names)
                        self.assertTrue(valid_order(path, relations))
                    else:
                        self.assertEqual(path[0], path[-1])
                        self.assertTrue(all(link in relations for link in zip(path, path[1:])))
                    sources = [s for edge in state["edges"] for s in edge["ids"]]
                    self.assertCountEqual(sources, state["pairs"].keys())
        print(f"Checked {cases:,} cases and {results:,} total timelines.")
