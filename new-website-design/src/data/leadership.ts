/**
 * Leadership directory data for KIUT Digital Club, academic year 2026/2027.
 *
 * The roster is transcribed from the club's leadership structure chart. Only
 * facts the club supplied are recorded here: no programmes, years, biographies
 * or responsibilities are invented for operational members, and no portrait is
 * guessed. `portrait` stays undefined until an approved photograph is supplied;
 * the profile component then shows a neutral placeholder instead of a face.
 */

export type LeadershipDepartment =
  | 'Executive Committee'
  | 'Project Management'
  | 'Communication & Branding'
  | 'Coordination Officers'
  | 'Event Planning Officers'

export type LeadershipMember = {
  id: string
  fullName: string
  position: string
  department: LeadershipDepartment
  /** Programme code as the club records it (for example BCS). */
  programme?: string
  /** Year of study, as recorded by the club. */
  academicYear?: string
  /** Portrait path. Undefined means no photograph is available yet. */
  portrait?: string
  /**
   * True while `portrait` is a temporary sample photograph, not the real member.
   * Replace the file (or the path) and drop this flag once the real photo arrives.
   */
  samplePortrait?: boolean
  biography?: string
  responsibilities?: string[]
  displayOrder: number
  academicSession: string
  active: boolean
}

const SESSION = '2026/2027'

export const LEADERSHIP_MEMBERS: LeadershipMember[] = [
  {
    id: 'chairperson',
    fullName: 'Isaya Benson Kibaso',
    position: 'Chairperson',
    department: 'Executive Committee',
    programme: 'BCS',
    academicYear: 'Year 2',
    displayOrder: 1,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'vice-chairperson',
    fullName: 'Abdulrahim Saleh Badru',
    position: 'Vice-Chairperson',
    department: 'Executive Committee',
    programme: 'BCS',
    academicYear: 'Year 2',
    displayOrder: 2,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'secretary',
    fullName: 'Martina Rhobi Genya',
    position: 'Secretary',
    department: 'Executive Committee',
    programme: 'BCS',
    academicYear: 'Year 3',
    displayOrder: 3,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'deputy-secretary',
    fullName: 'Clerius Clerius',
    position: 'Deputy Secretary',
    department: 'Executive Committee',
    programme: 'BCS',
    academicYear: 'Year 3',
    displayOrder: 4,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'treasurer',
    fullName: 'Irene Nisaghurwe Fanuel',
    position: 'Treasurer',
    department: 'Executive Committee',
    programme: 'CIT',
    academicYear: 'Year 2',
    displayOrder: 5,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-1',
    fullName: 'Paul Francis Wasira',
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 6,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-2',
    fullName: 'Marion Julius Kivuyo',
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 7,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-3',
    fullName: 'Gerry Gerald Mushi',
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 8,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-4',
    fullName: 'Perfect Sebastian Ninga',
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 9,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'communication-branding',
    fullName: 'Isack Fulgensi Ibrahimu',
    position: 'Communication & Branding',
    department: 'Communication & Branding',
    displayOrder: 10,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'coordination-officer-1',
    fullName: 'Jadin Kualifa Mpanda',
    position: 'Coordination Officer',
    department: 'Coordination Officers',
    displayOrder: 11,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'coordination-officer-2',
    fullName: 'Jabir Iddi Pande',
    position: 'Coordination Officer',
    department: 'Coordination Officers',
    displayOrder: 12,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'event-planning',
    fullName: 'Charles Alfa',
    position: 'Event Planning Officer',
    department: 'Event Planning Officers',
    displayOrder: 13,
    academicSession: SESSION,
    active: true,
  },
]

export type LeadershipTeam = {
  id: string
  title: string
  description: string
  department: LeadershipDepartment
}

/** Departments in the order the club presented them in its structure chart. */
export const LEADERSHIP_TEAMS: LeadershipTeam[] = [
  {
    id: 'project-management',
    title: 'Project Management',
    description: 'Driving project development, execution and delivery across Digital Club initiatives.',
    department: 'Project Management',
  },
  {
    id: 'communication-branding',
    title: 'Communication & Branding',
    description: "Managing the club's communication, visual identity and brand presentation.",
    department: 'Communication & Branding',
  },
  {
    id: 'coordination-officers',
    title: 'Coordination Officers',
    description: "Supporting coordination and collaboration across the club's activities and teams.",
    department: 'Coordination Officers',
  },
  {
    id: 'event-planning-officers',
    title: 'Event Planning Officers',
    description: 'Supporting the planning and coordination of Digital Club events and activities.',
    department: 'Event Planning Officers',
  },
]

export const LEADERSHIP_SESSION = '2026/2027'

/** Shown once on the page and in each profile while sample photographs are used. */
export const SAMPLE_PORTRAIT_NOTE =
  'Official member photographs will be published when the club supplies them.'

export function membersByDepartment(department: LeadershipDepartment): LeadershipMember[] {
  return LEADERSHIP_MEMBERS.filter((member) => member.active && member.department === department).sort(
    (a, b) => a.displayOrder - b.displayOrder,
  )
}

export const EXECUTIVE_COMMITTEE = membersByDepartment('Executive Committee')

/** Chairperson portrait for the editorial introduction, when supplied. */
export const CHAIRPERSON = LEADERSHIP_MEMBERS.find((member) => member.id === 'chairperson')
