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
const PORTRAITS = '/images/leadership'

export const LEADERSHIP_MEMBERS: LeadershipMember[] = [
  /* Executive Committee */
  {
    id: 'chairperson',
    fullName: 'Isaya Benson Kibaso',
    portrait: `${PORTRAITS}/sample-isaya-benson-kibaso.jpg`,
    samplePortrait: true,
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
    portrait: `${PORTRAITS}/sample-abdulrahim-saleh-badru.jpg`,
    samplePortrait: true,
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
    portrait: `${PORTRAITS}/sample-martina-rhobi-genya.jpg`,
    samplePortrait: true,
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
    fullName: 'Radhia Abdallah',
    position: 'Deputy Secretary',
    department: 'Executive Committee',
    displayOrder: 4,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'treasurer',
    fullName: 'Irene Nisaghurwe Fanuel',
    portrait: `${PORTRAITS}/sample-irene-nisaghurwe-fanuel.jpg`,
    samplePortrait: true,
    position: 'Treasurer',
    department: 'Executive Committee',
    programme: 'CIT',
    academicYear: 'Year 2',
    displayOrder: 5,
    academicSession: SESSION,
    active: true,
  },

  /* Project Management */
  {
    id: 'project-manager-1',
    fullName: 'Paul Francis Wasira',
    portrait: `${PORTRAITS}/sample-paul-francis-wasira.jpg`,
    samplePortrait: true,
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 6,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-2',
    fullName: 'Marion Julius Kivuyo',
    portrait: `${PORTRAITS}/sample-marion-julius-kivuyo.jpg`,
    samplePortrait: true,
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 7,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-3',
    fullName: 'Gerry Gerald Mushi',
    portrait: `${PORTRAITS}/sample-gerry-gerald-mushi.jpg`,
    samplePortrait: true,
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 8,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'project-manager-4',
    fullName: 'Perfect Sebastian Ninga',
    portrait: `${PORTRAITS}/sample-perfect-sebastian-ninga.jpg`,
    samplePortrait: true,
    position: 'Project Manager',
    department: 'Project Management',
    displayOrder: 9,
    academicSession: SESSION,
    active: true,
  },

  /* Communication & Branding */
  {
    id: 'communication-branding-1',
    fullName: 'Isack Fulgensi Ibrahimu',
    portrait: `${PORTRAITS}/sample-isack-fulgensi-ibrahimu.jpg`,
    samplePortrait: true,
    position: 'Communication & Branding',
    department: 'Communication & Branding',
    displayOrder: 10,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'communication-branding-2',
    fullName: 'Abubakar Sharifu',
    position: 'Communication & Branding',
    department: 'Communication & Branding',
    displayOrder: 11,
    academicSession: SESSION,
    active: true,
  },

  /* Coordination Officers */
  {
    id: 'coordination-officer-1',
    fullName: 'Jadin Kualifa Mpanda',
    portrait: `${PORTRAITS}/sample-jadin-kualifa-mpanda.jpg`,
    samplePortrait: true,
    position: 'Coordination Officer',
    department: 'Coordination Officers',
    displayOrder: 12,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'coordination-officer-2',
    fullName: 'Jabir Iddi Pande',
    portrait: `${PORTRAITS}/sample-jabir-iddi-pande.jpg`,
    samplePortrait: true,
    position: 'Coordination Officer',
    department: 'Coordination Officers',
    displayOrder: 13,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'coordination-officer-3',
    fullName: 'Shamim Abdallah',
    position: 'Coordination Officer',
    department: 'Coordination Officers',
    displayOrder: 14,
    academicSession: SESSION,
    active: true,
  },

  /* Event Planning Officers */
  {
    id: 'event-planning-1',
    fullName: 'Charles Alfa',
    portrait: `${PORTRAITS}/sample-charles-alfa.jpg`,
    samplePortrait: true,
    position: 'Event Planning Officer',
    department: 'Event Planning Officers',
    displayOrder: 15,
    academicSession: SESSION,
    active: true,
  },
  {
    id: 'event-planning-2',
    fullName: 'Clerius Clerius',
    portrait: `${PORTRAITS}/sample-clerius-clerius.jpg`,
    samplePortrait: true,
    position: 'Event Planning Officer',
    department: 'Event Planning Officers',
    programme: 'BCS',
    academicYear: 'Year 3',
    displayOrder: 16,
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
  'Portraits marked as samples are temporary. Members without a photograph on file show their initials.'

export function membersByDepartment(department: LeadershipDepartment): LeadershipMember[] {
  return LEADERSHIP_MEMBERS.filter((member) => member.active && member.department === department).sort(
    (a, b) => a.displayOrder - b.displayOrder,
  )
}

export const EXECUTIVE_COMMITTEE = membersByDepartment('Executive Committee')

/** Chairperson portrait for the editorial introduction, when supplied. */
export const CHAIRPERSON = LEADERSHIP_MEMBERS.find((member) => member.id === 'chairperson')
