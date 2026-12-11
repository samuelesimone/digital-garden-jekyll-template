---
title: Reading the VRP objective, one symbol at a time
interactive_math: true
annotations:
  objective:
    title: Minimise
    description: We look for the routes that make the expression that follows as small as possible.
  vehicles:
    title: Sum over vehicles
    description: Repeats the calculation for every vehicle v of the fleet, from 1 to m.
  arcs:
    title: Sum over arcs
    description: Looks at every ordered pair of nodes (i, j), that is, every possible direct trip.
  distance:
    title: Distance
    description: Length of the arc from node i to node j. It is known before we start.
  decision:
    title: Decision variable
    description: Equals 1 if vehicle v drives directly from node i to node j, and 0 otherwise. This is what the solver chooses.
  demand:
    title: Demand
    description: Amount of goods that customer j has ordered.
  capacity:
    title: Vehicle capacity
    description: The most that a single vehicle can carry. All vehicles are identical, so Q is the same for each of them.
---

Hover over, tap or tab to any coloured part of a formula to see what it means. Every occurrence of the same idea lights up together, in the formulas and in the text.

## The objective function

$$
\annot{objective}{\min}\;
\annot{vehicles}{\sum_{v=1}^{m}}
\annot{arcs}{\sum_{i=1}^{n}\sum_{j=1}^{n}}
\annot{distance}{d_{ij}}\,\annot{decision}{x_{ijv}}
$$

Read it from the inside out. The product \annottext{distance}{$$d_{ij}$$}\annottext{decision}{$$x_{ijv}$$} is the length of the arc from $$i$$ to $$j$$ when vehicle $$v$$ uses it, and zero when it does not. The \annottext{arcs}{sum over arcs} adds this up over every possible trip, giving the distance driven by one vehicle. The \annottext{vehicles}{sum over vehicles} adds the vehicles together. So we are asked to \annottext{objective}{minimise} the total distance driven by the whole fleet.

## The capacity constraint

$$
\sum_{i=1}^{n}\sum_{j=2}^{n} \annot{demand}{q_{j}}\,\annot{decision}{x_{ijv}}
\leq \annot{capacity}{Q}
\qquad \forall v \in \{1,\dots,m\}
$$

The same \annottext{decision}{decision variable} appears again. This time it selects the customers that vehicle $$v$$ visits, and each one adds its \annottext{demand}{demand $$q_j$$} to the load. The total load must not exceed the \annottext{capacity}{capacity $$Q$$} of the vehicle.
