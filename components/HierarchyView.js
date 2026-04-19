'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Home, Users, X, Mail, Phone, Building2 } from 'lucide-react'

// ─── Data helpers ─────────────────────────────────────────────────────────────

function useHierarchyData() {
  const [hierarchy, setHierarchy] = useState(null)
  const [agentMap, setAgentMap] = useState({})

  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(data => {
        setHierarchy(data.hierarchy || null)
        const map = {}
        for (const a of (data.agents || [])) map[a.id] = a
        setAgentMap(map)
      })
      .catch(() => {})
  }, [])

  return { hierarchy, agentMap }
}

/** Collect all agent IDs from any node in the hierarchy tree */
function collectMembers(node) {
  const ids = []
  if (node.members) ids.push(...node.members)
  if (node.head) ids.push(node.head)
  for (const child of node.areas || node.deptos || node.equipos || []) {
    ids.push(...collectMembers(child))
  }
  return [...new Set(ids)]
}

/** Count direct + indirect members in a node */
function countMembers(node) {
  return collectMembers(node).length
}

// ─── Agent Profile Popup ──────────────────────────────────────────────────────

function AgentProfilePopup({ agent, position, onClose }) {
  if (!agent) return null

  return (
    <AnimatePresence>
      <motion.div
        key="popup"
        className="fixed z-50 glass-card rounded-xl p-4 w-72 shadow-2xl border border-purple-500/40"
        style={{
          left: Math.min(position.x, window.innerWidth - 300),
          top: Math.min(position.y, window.innerHeight - 320),
        }}
        initial={{ opacity: 0, scale: 0.85, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.85 }}
        transition={{ duration: 0.15 }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <span className="text-3xl">{agent.emoji || '🤖'}</span>
          <div>
            <div className="font-bold text-sm" style={{ color: agent.color || '#00f5ff' }}>
              {agent.name || agent.id}
            </div>
            <div className="text-[10px] text-gray-400">{agent.role || ''}</div>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center gap-2 text-gray-400">
            <Building2 className="w-3 h-3 flex-shrink-0" />
            <span className="font-mono text-cyan-400">{agent.id}</span>
          </div>
          {agent.model && (
            <div className="flex items-center gap-2 text-gray-400">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-900/40 text-purple-300 border border-purple-800/50">
                {agent.model.replace('ollama/', '')}
              </span>
            </div>
          )}
          {agent.email && (
            <div className="flex items-center gap-2 text-gray-400">
              <Mail className="w-3 h-3 flex-shrink-0" />
              <span>{agent.email}</span>
            </div>
          )}
          {agent.phone && (
            <div className="flex items-center gap-2 text-gray-400">
              <Phone className="w-3 h-3 flex-shrink-0" />
              <span>{agent.phone}</span>
            </div>
          )}
          {agent.group && (
            <div className="text-[10px] text-gray-500">
              Grupo Prof. {agent.group}
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

// ─── Agent Card ───────────────────────────────────────────────────────────────

function AgentCard({ agentId, agentMap, isHead = false, onRightClick }) {
  const agent = agentMap[agentId]
  if (!agent && !agentId) return null

  const name = agent?.name || agentId
  const emoji = agent?.emoji || '🤖'
  const color = agent?.color || '#888'
  const role = agent?.role || ''

  return (
    <motion.div
      className={`flex items-center gap-2 p-2 rounded-lg cursor-context-menu hover:bg-white/5 transition-colors ${
        isHead ? 'border border-yellow-500/30 bg-yellow-900/10' : ''
      }`}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      onContextMenu={(e) => {
        e.preventDefault()
        onRightClick(agent || { id: agentId }, { x: e.clientX, y: e.clientY })
      }}
      title="Clic derecho para ver ficha"
    >
      <span className="text-xl">{emoji}</span>
      <div className="min-w-0">
        <div className="text-xs font-bold truncate" style={{ color }}>
          {name}
        </div>
        {role && <div className="text-[10px] text-gray-500 truncate">{role}</div>}
        {isHead && (
          <div className="text-[9px] text-yellow-500 uppercase tracking-wide">Responsable</div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Unit Card (top level) ────────────────────────────────────────────────────

function UnitCard({ unit, agentMap, onClick }) {
  const head = agentMap[unit.head] || {}
  const total = countMembers(unit)

  const colorMap = {
    staff: '#ffd60a',
    direction: '#00f5ff',
    external: '#ff6b35',
  }
  const color = colorMap[unit.type] || '#888'

  return (
    <motion.button
      onClick={onClick}
      className="glass-card rounded-xl p-4 text-left hover:border-cyan-500/50 transition-all group w-full"
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-start gap-3">
        <span className="text-3xl group-hover:scale-110 transition-transform">
          {unit.emoji}
        </span>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-sm mb-0.5" style={{ color }}>
            {unit.label}
          </div>
          {head.name && (
            <div className="text-[10px] text-gray-400 truncate">
              {head.emoji || '👤'} {head.name}
            </div>
          )}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-800 text-gray-400">
              <Users className="w-2.5 h-2.5 inline mr-1" />
              {total} agentes
            </span>
            {unit.areas && (
              <span className="text-[10px] text-gray-500">
                {unit.areas.length} áreas
              </span>
            )}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-cyan-400 transition-colors flex-shrink-0 mt-1" />
      </div>
    </motion.button>
  )
}

// ─── Level renderers ──────────────────────────────────────────────────────────

function MembersList({ members, head, agentMap, onRightClick }) {
  const allIds = [...new Set([head, ...(members || [])].filter(Boolean))]
  if (!allIds.length) return <p className="text-gray-500 text-xs">Sin miembros registrados</p>

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
      {allIds.map(id => (
        <AgentCard
          key={id}
          agentId={id}
          agentMap={agentMap}
          isHead={id === head}
          onRightClick={onRightClick}
        />
      ))}
    </div>
  )
}

function EquipoSection({ equipo, agentMap, onRightClick }) {
  return (
    <div className="glass-card rounded-lg p-3 mb-3">
      <div className="text-xs font-bold text-purple-400 mb-2 flex items-center gap-1">
        <Users className="w-3 h-3" />
        {equipo.label}
      </div>
      <MembersList
        members={equipo.members}
        head={equipo.head}
        agentMap={agentMap}
        onRightClick={onRightClick}
      />
    </div>
  )
}

function DptoSection({ dpto, agentMap, onRightClick, onDrillDown }) {
  return (
    <motion.div
      className="glass-card rounded-xl p-4 mb-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm font-bold text-cyan-400">{dpto.label}</div>
          {dpto.head && agentMap[dpto.head] && (
            <div className="text-[10px] text-gray-400">
              Resp: {agentMap[dpto.head].emoji} {agentMap[dpto.head].name}
            </div>
          )}
        </div>
      </div>
      {(dpto.equipos || []).map(eq => (
        <EquipoSection key={eq.id} equipo={eq} agentMap={agentMap} onRightClick={onRightClick} />
      ))}
    </motion.div>
  )
}

function AreaSection({ area, agentMap, onRightClick }) {
  return (
    <motion.div
      className="space-y-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="text-sm font-bold text-yellow-400">{area.label}</div>
        {area.head && agentMap[area.head] && (
          <span className="text-[10px] text-gray-400">
            — {agentMap[area.head].emoji} {agentMap[area.head].name}
          </span>
        )}
      </div>
      {(area.deptos || []).map(dp => (
        <DptoSection key={dp.id} dpto={dp} agentMap={agentMap} onRightClick={onRightClick} />
      ))}
      {/* Direct area members (no deptos) */}
      {!area.deptos && (
        <MembersList
          members={area.members}
          head={area.head}
          agentMap={agentMap}
          onRightClick={onRightClick}
        />
      )}
    </motion.div>
  )
}

// ─── Breadcrumb ───────────────────────────────────────────────────────────────

function Breadcrumb({ path, onNavigate }) {
  return (
    <nav className="flex items-center gap-1 text-xs mb-4 flex-wrap">
      <button
        onClick={() => onNavigate([])}
        className="text-cyan-400 hover:text-white flex items-center gap-1 transition-colors"
      >
        <Home className="w-3 h-3" />
        <span>Organización</span>
      </button>
      {path.map((step, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="w-3 h-3 text-gray-600" />
          <button
            onClick={() => onNavigate(path.slice(0, i + 1))}
            className={`transition-colors ${
              i === path.length - 1
                ? 'text-white font-bold'
                : 'text-cyan-400 hover:text-white'
            }`}
          >
            {step.label}
          </button>
        </span>
      ))}
    </nav>
  )
}

// ─── Main HierarchyView ───────────────────────────────────────────────────────

export default function HierarchyView() {
  const { hierarchy, agentMap } = useHierarchyData()
  const [path, setPath] = useState([]) // [{id, label, node}]
  const [popup, setPopup] = useState(null) // {agent, position}

  const handleRightClick = useCallback((agent, position) => {
    setPopup({ agent, position })
  }, [])

  const handleClosePopup = useCallback(() => setPopup(null), [])

  // Dismiss popup on click outside
  useEffect(() => {
    if (!popup) return
    const dismiss = () => setPopup(null)
    window.addEventListener('click', dismiss)
    return () => window.removeEventListener('click', dismiss)
  }, [popup])

  if (!hierarchy) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-cyan-500" />
          <h2 className="font-display text-xl text-cyber-cyan">Jerarquía Organizativa</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="glass-card rounded-xl p-4 animate-pulse h-24" />
          ))}
        </div>
      </div>
    )
  }

  const units = hierarchy.units || []
  const currentNode = path.length > 0 ? path[path.length - 1].node : null

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Building2 className="w-6 h-6 text-cyan-500" />
        <h2 className="font-display text-xl text-cyber-cyan">Jerarquía Organizativa</h2>
        <span className="text-[10px] text-gray-500 ml-auto">
          Clic en una dirección → navegar · Clic derecho en agente → ficha
        </span>
      </div>

      {/* Breadcrumb */}
      <Breadcrumb path={path} onNavigate={(newPath) => setPath(newPath)} />

      {/* Content */}
      <AnimatePresence mode="wait">
        {path.length === 0 ? (
          /* Level 0 — Unit cards */
          <motion.div
            key="units"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {units.map((unit, i) => (
              <motion.div key={unit.id} transition={{ delay: i * 0.05 }}>
                <UnitCard
                  unit={unit}
                  agentMap={agentMap}
                  onClick={() => setPath([{ id: unit.id, label: unit.label, node: unit }])}
                />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          /* Level 1+ — Inside a unit */
          <motion.div
            key={path.map(p => p.id).join('/')}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {/* Unit/area header */}
            <div className="glass-card rounded-xl p-4 mb-4 flex items-center gap-3">
              <span className="text-3xl">{currentNode.emoji || '📂'}</span>
              <div>
                <div className="font-bold text-white">{currentNode.label}</div>
                {currentNode.head && agentMap[currentNode.head] && (
                  <div className="text-xs text-gray-400">
                    Director/a: {agentMap[currentNode.head].emoji} {agentMap[currentNode.head].name}
                  </div>
                )}
                <div className="text-[10px] text-gray-500 mt-0.5">
                  {countMembers(currentNode)} agentes en total
                </div>
              </div>
            </div>

            {/* Direct members (staff, external) */}
            {currentNode.members && currentNode.members.length > 0 && (
              <div className="glass-card rounded-xl p-4 mb-4">
                <div className="text-xs font-bold text-gray-400 mb-3 uppercase tracking-wide">
                  Miembros directos
                </div>
                <MembersList
                  members={currentNode.members}
                  head={currentNode.head}
                  agentMap={agentMap}
                  onRightClick={handleRightClick}
                />
              </div>
            )}

            {/* Areas */}
            {currentNode.areas && currentNode.areas.length > 0 && (
              <div className="space-y-4">
                {currentNode.areas.map(area => (
                  <AreaSection
                    key={area.id}
                    area={area}
                    agentMap={agentMap}
                    onRightClick={handleRightClick}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent profile popup */}
      {popup && (
        <AgentProfilePopup
          agent={popup.agent}
          position={popup.position}
          onClose={handleClosePopup}
        />
      )}
    </div>
  )
}
