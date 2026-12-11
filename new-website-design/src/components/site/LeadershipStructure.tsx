import { useEffect, useRef, useState } from 'react'
import {
  EXECUTIVE_COMMITTEE,
  LEADERSHIP_TEAMS,
  membersByDepartment,
} from '../../data/leadership'

/** Standard easing for the whole chart, so every element moves the same way. */
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

/**
 * Watches the chart once. The sequence runs when the chart first becomes
 * visible and never restarts, so small scroll movements do not replay it.
 * With reduced motion the finished chart is shown at once.
 */
function useChartReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [state, setState] = useState({ active: false, reduced: false })

  useEffect(() => {
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced || typeof IntersectionObserver === 'undefined') {
      setState({ active: true, reduced })
      return
    }

    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        setState({ active: true, reduced: false })
        observer.disconnect()
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, active: state.active, reduced: state.reduced }
}

const CHAIN = EXECUTIVE_COMMITTEE
const BRANCHES = LEADERSHIP_TEAMS.map((team) => ({
  team,
  members: membersByDepartment(team.department),
}))

/** Positions of the five executive nodes and the four branch nodes. */
const NODE_TOP = 8
const NODE_HEIGHT = 64
const NODE_GAP = 96
const NODE_WIDTH = 260
const CENTER_X = 500
const BRANCH_X = [125, 375, 625, 875]
const BUS_Y = 500
const BRANCH_TOP = 532
const BRANCH_HEIGHT = 52
const NAME_TOP = 612

const NODE_DELAY = [0, 420, 840, 1260, 1680]
const LINK_DELAY = [220, 640, 1060, 1480, 1900]

function fade(delay: number, reduced: boolean, duration = 520) {
  return {
    opacity: reduced ? 1 : undefined,
    transition: `opacity ${duration}ms ${EASE} ${reduced ? 0 : delay}ms`,
  }
}

export function LeadershipStructure() {
  const { ref, active, reduced } = useChartReveal<HTMLDivElement>()

  /* Before the sequence starts, nodes are transparent. Once active they fade in
     with their own delay; reduced motion shows them immediately. */
  const nodeStyle = (delay: number) =>
    active ? { opacity: 1, transition: `opacity 520ms ${EASE} ${reduced ? 0 : delay}ms` } : { opacity: 0 }

  const lineProps = (delay: number) => ({
    pathLength: 1,
    strokeDasharray: 1,
    strokeDashoffset: active ? 0 : 1,
    style: {
      transition: `stroke-dashoffset 620ms ${EASE} ${reduced ? 0 : delay}ms`,
    },
  })

  return (
    <div ref={ref}>
      {/* Desktop and laptop: the full horizontal chart. */}
      <div className="mx-auto hidden max-w-[1000px] lg:block">
        <svg
          viewBox="0 0 1000 730"
          className="h-auto w-full font-sans"
          aria-labelledby="leadership-chart-title"
        >
          <title id="leadership-chart-title">
            KIUT Digital Club leadership structure, from the chairperson to the four operational departments.
          </title>

          {/* Two soft fields hold the chart: green behind the committee column,
              blue behind the department row. They are the composition the
              lines and nodes sit on, and they stay behind the type. */}
          <rect
            x={CENTER_X - 154}
            y={NODE_TOP - 20}
            width={308}
            height={4 * NODE_GAP + NODE_HEIGHT + 40}
            rx={26}
            fill="rgb(var(--brand-green))"
            fillOpacity={0.08}
          />
          <rect
            x={BRANCH_X[0] - 126}
            y={BUS_Y - 34}
            width={BRANCH_X[3] - BRANCH_X[0] + 252}
            height={BRANCH_HEIGHT + 118}
            rx={26}
            fill="rgb(var(--brand-blue))"
            fillOpacity={0.07}
          />

          {/* Committee lines take the exact KIUT Green; the four department
              branches take the exact Digital Club Blue. */}
          <g stroke="rgb(var(--brand-green))" strokeWidth={2} fill="none">
            {CHAIN.slice(1).map((_, index) => {
              const from = NODE_TOP + index * NODE_GAP + NODE_HEIGHT
              return (
                <line
                  key={`chain-${index}`}
                  x1={CENTER_X}
                  y1={from}
                  x2={CENTER_X}
                  y2={from + NODE_GAP - NODE_HEIGHT}
                  {...lineProps(LINK_DELAY[index])}
                />
              )
            })}
            <line
              x1={CENTER_X}
              y1={NODE_TOP + 4 * NODE_GAP + NODE_HEIGHT}
              x2={CENTER_X}
              y2={BUS_Y}
              {...lineProps(LINK_DELAY[4])}
            />
            <line
              x1={BRANCH_X[0]}
              y1={BUS_Y}
              x2={BRANCH_X[3]}
              y2={BUS_Y}
              strokeWidth={2.4}
              {...lineProps(2200)}
            />
            {/* The four department branches take the secondary blue, so the
                chart reads green for the committee and blue for the teams. */}
            {BRANCH_X.map((x, index) => (
              <line
                key={`drop-${x}`}
                x1={x}
                y1={BUS_Y}
                x2={x}
                y2={BRANCH_TOP}
                stroke="rgb(var(--brand-blue))"
                strokeWidth={2}
                {...lineProps(2600 + index * 140)}
              />
            ))}
          </g>

          <g className="text-ink-950">
            {CHAIN.map((member, index) => (
              <g key={member.id} style={nodeStyle(reduced ? 0 : NODE_DELAY[index])}>
                <rect
                  x={CENTER_X - NODE_WIDTH / 2}
                  y={NODE_TOP + index * NODE_GAP}
                  width={NODE_WIDTH}
                  height={NODE_HEIGHT}
                  rx={12}
                  fill="rgb(var(--brand-green))"
                  fillOpacity={0.1}
                  stroke="rgb(var(--brand-green))"
                  strokeOpacity={0.38}
                />
                <text
                  x={CENTER_X}
                  y={NODE_TOP + index * NODE_GAP + 28}
                  textAnchor="middle"
                  fontSize={15}
                  fontWeight={600}
                  fill="currentColor"
                >
                  {member.position}
                </text>
                <text
                  className="text-ink-600"
                  x={CENTER_X}
                  y={NODE_TOP + index * NODE_GAP + 48}
                  textAnchor="middle"
                  fontSize={13}
                  fill="currentColor"
                >
                  {member.fullName}
                </text>
              </g>
            ))}
          </g>

          {BRANCHES.map(({ team, members }, index) => {
            const x = BRANCH_X[index]
            return (
              <g key={team.id} style={nodeStyle(reduced ? 0 : 2950 + index * 160)}>
                <rect
                  x={x - 108}
                  y={BRANCH_TOP}
                  width={216}
                  height={BRANCH_HEIGHT}
                  rx={10}
                  fill="rgb(var(--brand-blue))"
                  fillOpacity={0.1}
                  stroke="rgb(var(--brand-blue))"
                  strokeOpacity={0.4}
                />
                <text
                  x={x}
                  y={BRANCH_TOP + 31}
                  textAnchor="middle"
                  fontSize={14}
                  fontWeight={600}
                  fill="rgb(var(--ink-950))"
                >
                  {team.title}
                </text>
                <g style={nodeStyle(reduced ? 0 : 3350 + index * 160)}>
                  {members.map((member, line) => (
                    <text
                      key={member.id}
                      x={x}
                      y={NAME_TOP + 23 * line + 16}
                      textAnchor="middle"
                      fontSize={13}
                      fill="rgb(var(--ink-600))"
                    >
                      {member.fullName}
                    </text>
                  ))}
                </g>
              </g>
            )
          })}
        </svg>
      </div>

      {/* Phones and small tablets: the same hierarchy read from top to bottom. */}
      <div className="lg:hidden">
        <div className="relative pl-6">
          <span
            aria-hidden
            className="absolute left-0 top-1 h-[calc(100%-0.5rem)] w-px origin-top bg-brand-500"
            style={{
              transform: `scaleY(${active ? 1 : 0})`,
              transition: `transform 900ms ${EASE} ${reduced ? 0 : 120}ms`,
            }}
          />
          <ol className="space-y-5">
            {CHAIN.map((member, index) => (
              <li key={member.id} style={active ? { ...fade(120 + index * 160, reduced) } : { opacity: 0 }}>
                <p className="text-[0.75rem] leading-5 text-ink-500">{member.position}</p>
                <p className="mt-0.5 text-[0.9375rem] font-medium leading-snug text-ink-950">{member.fullName}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 grid gap-x-6 gap-y-7 sm:grid-cols-2">
          {BRANCHES.map(({ team, members }, index) => (
            <div
              key={team.id}
              className="border-t border-line pt-4"
              style={active ? fade(1000 + index * 160, reduced) : { opacity: 0 }}
            >
              <h3 className="text-[0.9375rem] font-medium leading-snug text-ink-950">{team.title}</h3>
              <ul className="mt-2 space-y-1">
                {members.map((member) => (
                  <li key={member.id} className="text-[0.8125rem] leading-6 text-ink-600">
                    {member.fullName}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
