#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

function resolvePartExists(CFG, partKind, partId) {
  if (!partKind || !partId) return true;
  switch (partKind) {
    case 'cond':
      return Boolean(CFG.cond(partId));
    case 'branch':
      return Boolean(CFG.branch(partId));
    case 'mod':
      return Boolean(CFG.mod(partId));
    case 'effect':
      return Boolean(CFG.effect(partId));
    case 'count':
      return partId === 'count';
    default:
      return false;
  }
}

function validateGraphCommon(graph, kindsDict, label, nodeChecker) {
  assert.ok(graph && Array.isArray(graph.nodes) && graph.nodes.length > 0, `${label}: missing nodes`);
  assert.ok(Array.isArray(graph.edges) && graph.edges.length > 0, `${label}: missing edges`);

  const nodeMap = new Map();
  for (const n of graph.nodes) {
    assert.ok(n.id, `${label}: node missing id`);
    assert.equal(nodeMap.has(n.id), false, `${label}: duplicate node id ${n.id}`);
    assert.ok(n.kind in kindsDict, `${label}: node ${n.id} unknown kind ${n.kind}`);
    nodeChecker(n);
    nodeMap.set(n.id, n);
  }

  const entries = graph.nodes.filter((n) => n.role === 'entry');
  const exits = graph.nodes.filter((n) => n.role === 'exit');
  assert.equal(entries.length, 1, `${label}: expected exactly 1 entry node, got ${entries.length}`);
  assert.ok(exits.length >= 1, `${label}: expected >= 1 exit node, got ${exits.length}`);

  const outEdges = new Map();
  for (const n of graph.nodes) outEdges.set(n.id, []);

  for (const e of graph.edges) {
    assert.ok(nodeMap.has(e.from), `${label}: edge ${e.id} unknown from ${e.from}`);
    assert.ok(nodeMap.has(e.to), `${label}: edge ${e.id} unknown to ${e.to}`);
    outEdges.get(e.from).push(e);
  }

  // Gateways must have >= 2 outgoing branches
  for (const g of graph.nodes.filter((n) => n.role === 'gateway' || n.kind === 'gateway')) {
    const outs = outEdges.get(g.id) || [];
    assert.ok(outs.length >= 2, `${label}: gateway ${g.id} must have >= 2 outgoing edges (got ${outs.length})`);
  }

  // BFS reachability from entry
  const visited = new Set([entries[0].id]);
  const q = [entries[0].id];
  while (q.length > 0) {
    const cur = q.shift();
    for (const e of outEdges.get(cur) || []) {
      if (!visited.has(e.to)) {
        visited.add(e.to);
        q.push(e.to);
      }
    }
  }
  for (const n of graph.nodes) {
    assert.ok(visited.has(n.id), `${label}: unreachable node ${n.id} from entry ${entries[0].id}`);
  }

  // Check DAG on non-cyclic edges + explicit bounded cyclic annotations
  const state = new Map(); // 0=unvisited, 1=visiting, 2=done
  function dfsNonCyclic(u) {
    state.set(u, 1);
    for (const e of outEdges.get(u) || []) {
      if (e.cyclic) {
        assert.ok(
          typeof e.maxHops === 'number' && e.maxHops > 0,
          `${label}: cyclic edge ${e.id} must define bounded maxHops > 0`
        );
        continue;
      }
      const st = state.get(e.to) || 0;
      assert.notEqual(st, 1, `${label}: unmarked cycle detected on edge ${e.id} (${e.from} -> ${e.to})`);
      if (st === 0) dfsNonCyclic(e.to);
    }
    state.set(u, 2);
  }
  for (const n of graph.nodes) {
    if (!state.has(n.id)) dfsNonCyclic(n.id);
  }
}

export function verifyFlowGraphs(CFG) {
  assert.ok(CFG.COMBAT_FLOW_KINDS && Object.keys(CFG.COMBAT_FLOW_KINDS).length >= 5, 'Missing COMBAT_FLOW_KINDS');
  assert.ok(Array.isArray(CFG.COMBAT_FLOW_TEMPLATES) && CFG.COMBAT_FLOW_TEMPLATES.length >= 3, 'Expected >= 3 COMBAT_FLOW_TEMPLATES');

  for (const tpl of CFG.COMBAT_FLOW_TEMPLATES) {
    validateGraphCommon(tpl, CFG.COMBAT_FLOW_KINDS, `COMBAT_FLOW_TEMPLATE(${tpl.id})`, (n) => {
      assert.ok(
        resolvePartExists(CFG, n.partKind, n.partId),
        `COMBAT_FLOW_TEMPLATE(${tpl.id}): invalid part ${n.partKind}:${n.partId} on node ${n.id}`
      );
      if (n.partKind === 'count') {
        assert.ok(typeof n.n === 'number' && n.n >= 1, `COMBAT_FLOW_TEMPLATE(${tpl.id}): count node ${n.id} needs n >= 1`);
      }
    });
  }

  assert.ok(CFG.CAMPAIGN_FLOW_KINDS && Object.keys(CFG.CAMPAIGN_FLOW_KINDS).length >= 5, 'Missing CAMPAIGN_FLOW_KINDS');
  const camKeys = Object.keys(CFG.CAMPAIGN_FLOW_GRAPHS || {});
  assert.ok(camKeys.length >= 1, 'Expected >= 1 CAMPAIGN_FLOW_GRAPHS');

  for (const k of camKeys) {
    const g = CFG.CAMPAIGN_FLOW_GRAPHS[k];
    validateGraphCommon(g, CFG.CAMPAIGN_FLOW_KINDS, `CAMPAIGN_FLOW_GRAPH(${k})`, (n) => {
      if (n.stageId) {
        const st = CFG.stageDef(n.stageId);
        assert.ok(st, `CAMPAIGN_FLOW_GRAPH(${k}): unknown stageId ${n.stageId} on node ${n.id}`);
        if (n.nodeId) {
          const sn = (st.nodes || []).find((x) => x.id === n.nodeId);
          assert.ok(sn, `CAMPAIGN_FLOW_GRAPH(${k}): unknown nodeId ${n.nodeId} in ${n.stageId}`);
        }
      }
      if (n.motifId) {
        assert.ok(CFG.vol2Motif(n.motifId), `CAMPAIGN_FLOW_GRAPH(${k}): unknown motifId ${n.motifId}`);
      }
    });
  }

  return {
    combatTemplates: CFG.COMBAT_FLOW_TEMPLATES.length,
    campaignGraphs: camKeys.length,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ROOT = process.cwd();
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const src = fs.readFileSync(path.join(ROOT, 'src/core/config.js'), 'utf8');
  vm.runInContext(src, sandbox, { filename: 'src/core/config.js' });
  const summary = verifyFlowGraphs(sandbox.window.FW.CFG);
  console.log(`FLOW GRAPH CHECK PASSED (${summary.combatTemplates} combat templates, ${summary.campaignGraphs} campaign graphs)`);
}
