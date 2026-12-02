/**
 * The single demo seed for the Learning Hub.
 *
 * Everything the LMS shows — courses, curriculum, question banks, practical
 * tasks, demo learners, certificates, achievements, ledger entries, sessions
 * and warmups — is generated here from one coherent description so the same
 * member has the same progress, certificates and points everywhere.
 *
 * The records are fictional. They never touch the Flask API and never claim to
 * be official KIUT courses, certificates or student results.
 */

import type {
  AccessKind,
  Achievement,
  Assessment,
  Certificate,
  CertificateAccess,
  Course,
  Difficulty,
  Enrollment,
  LearningPath,
  LmsLesson,
  LmsMember,
  LmsModule,
  LmsNotification,
  LmsSession,
  LmsState,
  LmsWarmup,
  PointTransaction,
  PracticalSubmission,
  PracticalTask,
  Question,
  SubmissionState,
  AuditEvent,
} from './types'

/* ------------------------------------------------------------- course seeds */

type SeedQuestion = {
  type?: 'single' | 'multi' | 'boolean' | 'short'
  prompt: string
  options?: string[]
  answer: number | number[] | boolean | string[]
  explanation: string
}

type CourseSeed = {
  id: string
  title: string
  category: string
  difficulty: Difficulty
  hours: number
  access: AccessKind
  freeModules?: number
  certificate: CertificateAccess
  summary: string
  description: string
  outcomes: string[]
  prerequisites: string[]
  theory: string[]
  modules: { title: string; summary: string; lessons: string[] }[]
  bank: SeedQuestion[]
  practical?: {
    title: string
    brief: string
    objectives: string[]
    deliverables: string
    acceptedFiles: string
    rubric: { label: string; points: number }[]
  }
}

const DOC: Record<string, { label: string; url: string }> = {
  web: { label: 'MDN web documentation', url: 'https://developer.mozilla.org/en-US/docs/Learn' },
  js: { label: 'MDN JavaScript guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
  python: { label: 'The Python tutorial', url: 'https://docs.python.org/3/tutorial/' },
  cpp: { label: 'cppreference', url: 'https://en.cppreference.com/w/cpp' },
  net: { label: 'RFC 1918 address allocation', url: 'https://www.rfc-editor.org/rfc/rfc1918' },
  cyber: { label: 'OWASP Top 10', url: 'https://owasp.org/www-project-top-ten/' },
  design: { label: 'Figma resource library', url: 'https://www.figma.com/resource-library/' },
  a11y: { label: 'W3C form accessibility tutorial', url: 'https://www.w3.org/WAI/tutorials/forms/' },
}

const seeds: CourseSeed[] = [
  {
    id: 'web-foundations',
    title: 'Introduction to Web Development',
    category: 'Web Development',
    difficulty: 'Beginner',
    hours: 10,
    access: 'free',
    certificate: 'free',
    summary: 'How the web actually works, and how a page gets from a server to a screen.',
    description:
      'A first course for members who have never built a page. It explains the request/response cycle, the three languages of the front end, how browsers render a document, and how to publish a small static site.',
    outcomes: [
      'Explain what happens between typing a URL and seeing a page',
      'Write a valid HTML document with semantic structure',
      'Apply CSS to control layout, colour and type',
      'Use browser developer tools to inspect and debug a page',
      'Publish a static site and verify it loads from a public URL',
    ],
    prerequisites: ['A laptop and a text editor'],
    theory: [
      'The web is a request and response system. The browser resolves a hostname through DNS, opens a TCP connection, sends an HTTP request, and renders whatever the server sends back. Every page you have used is that exchange repeated.',
      'HTML describes meaning, not appearance. A heading is a heading because the document says so, and the browser chooses a default size. Keeping meaning in the markup is what lets screen readers, search engines and your own future stylesheets make sense of a page.',
      'CSS separates presentation from structure. Selectors match elements, declarations set properties, and the cascade decides which rule wins when two rules disagree. Specificity explains most “why is this style ignored” questions.',
      'The browser builds a document tree, computes styles, lays out boxes and paints pixels. Layout happens in that order, which is why changing a width can move everything below it.',
      'Developer tools are the working surface of the front end. The elements panel shows the live document, the styles panel shows the winning rule and where it came from, and the network panel shows each request with its status, size and timing.',
      'Publishing a static site means putting files where a web server can read them. A repository with an index.html file and a hosting service is enough; the important habit is verifying the published URL instead of assuming the files are live.',
    ],
    modules: [
      {
        title: 'How the web works',
        summary: 'Requests, responses and the pieces that sit between them.',
        lessons: ['The request and response cycle', 'DNS, hosts and addresses', 'Reading a network request'],
      },
      {
        title: 'Structuring a page',
        summary: 'HTML as the meaning of the document.',
        lessons: ['Documents, elements and attributes', 'Semantic landmarks', 'Links, images and text'],
      },
      {
        title: 'Styling basics',
        summary: 'The cascade, the box model and readable type.',
        lessons: ['Selectors and the cascade', 'The box model in practice', 'Type, colour and spacing'],
      },
      {
        title: 'Publishing a site',
        summary: 'From local files to a page other people can open.',
        lessons: ['Project structure and assets', 'Deploying static files', 'Checking the live page'],
      },
    ],
    bank: [
      {
        prompt: 'Which protocol does a browser use to request a page from a web server?',
        options: ['HTTP or HTTPS', 'SMTP', 'FTP', 'SSH'],
        answer: 0,
        explanation: 'Pages are delivered over HTTP; HTTPS is HTTP carried inside TLS.',
      },
      {
        prompt: 'What does DNS do?',
        options: ['Compresses images', 'Resolves a hostname to an IP address', 'Encrypts form data', 'Renders HTML'],
        answer: 1,
        explanation: 'DNS maps names such as example.org to the numeric address of a server.',
      },
      {
        type: 'multi',
        prompt: 'Which of these are semantic HTML elements?',
        options: ['<header>', '<div>', '<nav>', '<span>'],
        answer: [0, 2],
        explanation: 'header and nav describe the role of their content; div and span are generic containers.',
      },
      {
        type: 'boolean',
        prompt: 'CSS controls the structure and meaning of a document.',
        answer: false,
        explanation: 'HTML carries structure and meaning; CSS controls presentation.',
      },
      {
        prompt: 'Which HTTP status code means the resource was not found?',
        options: ['200', '301', '404', '500'],
        answer: 2,
        explanation: '404 is the standard “not found” response.',
      },
      {
        prompt: 'What is the purpose of the browser network panel?',
        options: [
          'Editing the live document',
          'Showing requests, status codes and timings',
          'Writing CSS rules',
          'Publishing files',
        ],
        answer: 1,
        explanation: 'The network panel records each request and its response metadata.',
      },
      {
        type: 'short',
        prompt: 'In one word, what does the “C” in CSS stand for?',
        answer: ['cascading'],
        explanation: 'CSS is Cascading Style Sheets; the cascade decides conflicts between rules.',
      },
    ],
    practical: {
      title: 'Build and publish a one-page profile',
      brief:
        'Create a single HTML page about yourself with a heading, a short biography, a list of interests, an image and a contact link. Style it with a separate stylesheet and publish it.',
      objectives: ['Write a valid document', 'Use semantic landmarks', 'Link an external stylesheet'],
      deliverables: 'A public URL plus the index.html and style.css files, or an archive containing both.',
      acceptedFiles: 'ZIP archive up to 5 MB, or a text submission with the URL and key fragments.',
      rubric: [
        { label: 'Valid, semantic HTML', points: 40 },
        { label: 'Styling and readability', points: 40 },
        { label: 'Working published URL', points: 20 },
      ],
    },
  },
  {
    id: 'html-css',
    title: 'HTML and CSS Foundations',
    category: 'Web Development',
    difficulty: 'Beginner',
    hours: 12,
    access: 'free',
    certificate: 'free',
    summary: 'Semantic markup, modern layout with flexbox and grid, and responsive forms.',
    description:
      'A practical course that takes a member from plain documents to a responsive page layout. It covers semantic structure, flexbox, grid, responsive breakpoints, accessible forms and basic performance hygiene.',
    outcomes: [
      'Choose elements that describe content accurately',
      'Build two-dimensional layouts with grid and one-dimensional layouts with flexbox',
      'Design mobile-first breakpoints instead of desktop fixes',
      'Label every form control and explain its purpose to assistive technology',
      'Keep a page lightweight by optimising images and fonts',
    ],
    prerequisites: ['Introduction to Web Development, or equivalent familiarity with HTML'],
    theory: [
      'Semantic markup is a contract with every consumer of the page: browsers, assistive technology, search engines and the next developer. A button that is a div loses keyboard behaviour, focus handling and the role that tells a screen reader what it is.',
      'Flexbox distributes space along one axis. Alignment, wrapping, ordering and growth are all properties of the container, which is why a single display:flex declaration can replace stacks of floats and clears.',
      'Grid works on two axes at once. Explicit tracks define columns and rows, and the fr unit distributes leftover space. Grid is the right tool when the relationship between rows and columns matters.',
      'Mobile-first responsive design starts with the narrow layout, then adds enhancement as space becomes available. Media queries should describe content needs, not device names; a card that needs 28rem is a better breakpoint than “tablet”.',
      'Forms are where accessibility failures are most common. Every input needs an associated label, errors must be announced in text, and focus must move predictably. Placeholders are hints, never labels.',
      'A fast page is usually a small page. Compress and size images before upload, avoid loading fonts you do not use, and measure with the browser rather than guessing which asset is heavy.',
    ],
    modules: [
      {
        title: 'Semantic HTML',
        summary: 'Elements that describe content instead of containers that hide it.',
        lessons: ['Sections, articles and headings', 'Lists, tables and captions', 'Accessible images and links'],
      },
      {
        title: 'CSS layout',
        summary: 'Flexbox and grid, and when each one is the right tool.',
        lessons: ['Flex containers and items', 'Grid tracks and areas', 'Positioning and stacking'],
      },
      {
        title: 'Responsive design',
        summary: 'Designing for the smallest screen first.',
        lessons: ['Relative units and fluid type', 'Mobile-first breakpoints', 'Responsive media and tables'],
      },
      {
        title: 'Forms and accessibility',
        summary: 'Controls people can actually complete.',
        lessons: ['Labels and form structure', 'Validation and error text', 'Keyboard and focus order'],
      },
    ],
    bank: [
      {
        prompt: 'Which element is the correct control for an action that changes the page?',
        options: ['<a href="#">', '<button type="button">', '<div role="link">', '<span onclick>'],
        answer: 1,
        explanation: 'A button is focusable, announced as a button and activates with Enter and Space.',
      },
      {
        prompt: 'What does display: flex do?',
        options: [
          'Turns the element into a one-axis layout container',
          'Creates a two-axis grid',
          'Removes the element from layout',
          'Floats children to the left',
        ],
        answer: 0,
        explanation: 'Flexbox lays children out along a single main axis.',
      },
      {
        type: 'multi',
        prompt: 'Which practices improve form accessibility?',
        options: [
          'Associating a <label> with every control',
          'Using placeholder text instead of a label',
          'Announcing errors in text',
          'Keeping a logical focus order',
        ],
        answer: [0, 2, 3],
        explanation: 'Labels, textual errors and predictable focus are all required; placeholders are not labels.',
      },
      {
        prompt: 'What does the fr unit do in CSS grid?',
        options: ['Fixes a column width', 'Distributes leftover space', 'Sets font size', 'Creates a flex gap'],
        answer: 1,
        explanation: 'fr shares the free space in the grid container.',
      },
      {
        type: 'boolean',
        prompt: 'A mobile-first stylesheet starts with the narrow layout and adds larger-screen rules through min-width media queries.',
        answer: true,
        explanation: 'That is the definition of mobile-first enhancement.',
      },
      {
        prompt: 'Why should images be resized before upload?',
        options: ['To change their licence', 'To reduce transfer size', 'To improve alt text', 'To make them semantic'],
        answer: 1,
        explanation: 'Serving a 4000px image into a 400px slot wastes bandwidth on every visit.',
      },
      {
        type: 'short',
        prompt: 'Which attribute provides a text alternative for an image?',
        answer: ['alt', 'alt attribute'],
        explanation: 'The alt attribute is read when an image cannot be seen.',
      },
    ],
    practical: {
      title: 'Responsive course landing page',
      brief:
        'Build a landing page for a fictional club course with a hero, a curriculum list, a schedule table and a registration form. It must remain usable at 360px wide and pass a keyboard-only walkthrough.',
      objectives: ['Use grid and flexbox deliberately', 'Keep a logical heading order', 'Label every form control'],
      deliverables: 'A ZIP of the page or a public URL, plus a short note describing the breakpoints chosen.',
      acceptedFiles: 'ZIP up to 5 MB; screenshots are welcome but not a substitute for the files.',
      rubric: [
        { label: 'Semantic structure and headings', points: 30 },
        { label: 'Responsive behaviour', points: 40 },
        { label: 'Form accessibility', points: 30 },
      ],
    },
  },
  {
    id: 'javascript',
    title: 'JavaScript Fundamentals',
    category: 'Programming',
    difficulty: 'Intermediate',
    hours: 16,
    access: 'partial',
    freeModules: 2,
    certificate: 'premium',
    summary: 'Values, functions, the DOM and asynchronous work in the language of the browser.',
    description:
      'A programming course for members who already write HTML and CSS. The first half covers the language; the second half applies it to the document, events and asynchronous data. The certificate assessment requires Premium.',
    outcomes: [
      'Work confidently with values, operators and control flow',
      'Write and compose functions, and reason about scope',
      'Read and update the DOM without losing event handling',
      'Handle asynchronous work with promises and async/await',
      'Debug a script using the console and breakpoints',
    ],
    prerequisites: ['HTML and CSS Foundations'],
    theory: [
      'JavaScript is dynamically typed but not untyped. Values have types, and operators coerce them in rules worth knowing: strict equality avoids the surprises of ==, and typeof null returning “object” is a historical quirk rather than a design intent.',
      'Scope determines what a name refers to. let and const are block scoped, var is function scoped, and closures let a function keep access to the scope where it was created. Most “why is this value stale” bugs are scope questions.',
      'The DOM is a live tree. Querying returns element references, changing a property updates the page, and re-rendering by replacing innerHTML destroys listeners and focus. Prefer targeted updates or a rendering library.',
      'Events bubble from the target upwards. Delegation attaches one listener to a container and uses event.target to decide what was clicked, which keeps behaviour working for elements added later.',
      'Asynchronous work does not block the page. A promise represents a future value, await pauses only the enclosing async function, and unhandled rejections disappear silently unless you catch them at the boundary where you can act.',
      'Debugging is a skill, not a last resort. Set a breakpoint, inspect the call stack, read the scope pane. console.log is fine for a quick question but a breakpoint answers “what exactly is this value here”.',
    ],
    modules: [
      {
        title: 'Language basics',
        summary: 'Values, operators and control flow.',
        lessons: ['Values and types', 'Conditions and loops', 'Arrays and objects'],
      },
      {
        title: 'Functions and scope',
        summary: 'Reusable behaviour and the rules that govern names.',
        lessons: ['Declarations, expressions and arrows', 'Scope and closures', 'Working with callbacks'],
      },
      {
        title: 'The DOM',
        summary: 'Reading and changing the document safely.',
        lessons: ['Selecting and updating elements', 'Events and delegation', 'Forms and validation'],
      },
      {
        title: 'Async JavaScript',
        summary: 'Promises, awaits and the network.',
        lessons: ['Promises and errors', 'async and await', 'Fetching and rendering data'],
      },
    ],
    bank: [
      {
        prompt: 'Which declaration creates a block-scoped constant?',
        options: ['var', 'let', 'const', 'static'],
        answer: 2,
        explanation: 'const is block scoped and cannot be reassigned.',
      },
      {
        prompt: 'What does a closure keep alive?',
        options: ['The global object', 'The scope where the function was created', 'Only its arguments', 'The DOM tree'],
        answer: 1,
        explanation: 'A closure retains its lexical environment even after the outer call returns.',
      },
      {
        type: 'multi',
        prompt: 'Which statements about promises are true?',
        options: [
          'await pauses the enclosing async function',
          'A promise can resolve once and only once',
          'Unhandled rejections always stop the page',
          'then returns a new promise',
        ],
        answer: [0, 1, 3],
        explanation: 'Unhandled rejections are reported, but they do not stop the page like an uncaught synchronous error.',
      },
      {
        type: 'boolean',
        prompt: 'Setting innerHTML on a container preserves event listeners on its children.',
        answer: false,
        explanation: 'Replacing innerHTML destroys the old nodes, and their listeners with them.',
      },
      {
        prompt: 'What does event delegation rely on?',
        options: ['Event bubbling', 'CSS specificity', 'Local storage', 'The call stack'],
        answer: 0,
        explanation: 'A parent listener receives bubbled events from its descendants.',
      },
      {
        prompt: 'Which comparison avoids type coercion?',
        options: ['==', '===', '!=', '>'],
        answer: 1,
        explanation: 'Strict equality compares value and type without coercion.',
      },
      {
        type: 'short',
        prompt: 'Which keyword pauses inside an async function until a promise settles?',
        answer: ['await'],
        explanation: 'await suspends the async function without blocking the page.',
      },
    ],
    practical: {
      title: 'Build a study tracker',
      brief:
        'Create a small page that stores study sessions in local storage: add a session with a subject and minutes, list the sessions, show the weekly total, and remove an entry. Include an empty state.',
      objectives: ['Handle form events', 'Persist and read structured data', 'Render a list without losing listeners'],
      deliverables: 'A ZIP of the project or a public URL, plus a paragraph on the data shape you stored.',
      acceptedFiles: 'ZIP up to 5 MB.',
      rubric: [
        { label: 'Working interactions', points: 50 },
        { label: 'Code clarity', points: 30 },
        { label: 'Explanation of data model', points: 20 },
      ],
    },
  },
  {
    id: 'python',
    title: 'Python Fundamentals',
    category: 'Data & AI',
    difficulty: 'Beginner',
    hours: 14,
    access: 'free',
    certificate: 'free',
    summary: 'Readable programs, core data structures, files and a first data workflow.',
    description:
      'An introduction to programming with Python for members who want a general-purpose language for scripting, data work and automation. The course assumes no prior programming experience.',
    outcomes: [
      'Write and run a Python script from the command line',
      'Use lists, dictionaries, sets and tuples appropriately',
      'Structure code with functions, modules and clear names',
      'Read and write text and CSV files safely',
      'Summarise a small dataset without a notebook',
    ],
    prerequisites: ['None'],
    theory: [
      'Python values readability. Indentation is syntax, names are conventional (snake_case), and the standard library ships with a great deal of what beginners need: paths, dates, CSV, JSON, statistics.',
      'Lists keep order and allow duplicates; sets answer membership questions quickly; dictionaries map keys to values and preserve insertion order. Choosing the right structure removes most manual searching from a program.',
      'Functions turn a script into something you can test. A function with a clear name, a small job and an explicit return is easier to reuse than a block of code that prints a result.',
      'Files are a resource with a lifecycle. Using a with block guarantees the handle is closed, and specifying the encoding avoids platform-dependent decoding surprises.',
      'CSV is a convenient interchange format but not a database. Reading rows into dictionaries keyed by the header gives you readable code; validating types is still your job.',
      'Errors are information. Reading the traceback from the bottom up names the exception and the exact line, which is usually enough to fix the problem without guessing.',
    ],
    modules: [
      {
        title: 'First programs',
        summary: 'Running code and controlling flow.',
        lessons: ['Installing and running Python', 'Variables and input', 'Conditions and loops'],
      },
      {
        title: 'Data structures',
        summary: 'Choosing the right container.',
        lessons: ['Lists and tuples', 'Dictionaries and sets', 'Comprehensions and iteration'],
      },
      {
        title: 'Functions and files',
        summary: 'Code that can be reused and stored.',
        lessons: ['Defining functions', 'Modules and imports', 'Reading and writing files'],
      },
      {
        title: 'Working with data',
        summary: 'A first end-to-end data task.',
        lessons: ['Parsing CSV', 'Aggregating values', 'Producing a readable report'],
      },
    ],
    bank: [
      {
        prompt: 'Which structure maps keys to values?',
        options: ['list', 'tuple', 'dict', 'set'],
        answer: 2,
        explanation: 'A dictionary stores key/value pairs and preserves insertion order.',
      },
      {
        prompt: 'What does a with block guarantee?',
        options: ['The file is closed', 'The program exits', 'The data is valid', 'The file is encrypted'],
        answer: 0,
        explanation: 'The context manager closes the file even when an error occurs.',
      },
      {
        type: 'multi',
        prompt: 'Which of these are immutable?',
        options: ['tuple', 'list', 'string', 'dict'],
        answer: [0, 2],
        explanation: 'Tuples and strings cannot be changed in place; lists and dicts can.',
      },
      {
        type: 'boolean',
        prompt: 'Python requires a semicolon at the end of every statement.',
        answer: false,
        explanation: 'Statements end at the newline; indentation defines blocks.',
      },
      {
        prompt: 'What is the output of len("club")?',
        options: ['3', '4', '5', 'An error'],
        answer: 1,
        explanation: 'The string has four characters.',
      },
      {
        prompt: 'Which tool shows the exception type and line number?',
        options: ['The traceback', 'pip', 'venv', 'The interpreter banner'],
        answer: 0,
        explanation: 'The traceback reports the call stack and the failing line.',
      },
      {
        type: 'short',
        prompt: 'Which built-in opens a file inside a managed context?',
        answer: ['open'],
        explanation: 'open() returns a file object usable with a with block.',
      },
    ],
  },
  {
    id: 'cpp',
    title: 'C++ Programming Foundations',
    category: 'Programming',
    difficulty: 'Advanced',
    hours: 18,
    access: 'partial',
    freeModules: 2,
    certificate: 'premium',
    summary: 'Compilation, types and memory, classes and the standard library.',
    description:
      'A demanding introduction to C++ for members preparing for systems, embedded or performance work. It explains the compilation model, object lifetimes and the parts of the standard library worth knowing early.',
    outcomes: [
      'Explain preprocessing, compilation and linking',
      'Use references, pointers and const correctly',
      'Manage object lifetime and understand RAII',
      'Design a small class with a clear invariant',
      'Use the standard containers and algorithms',
    ],
    prerequisites: ['Python Fundamentals or another programming language'],
    theory: [
      'C++ separates translation from linking. Each translation unit is compiled independently, declarations tell the compiler what exists elsewhere, and the linker resolves names — which is why a missing definition fails at link time, not compile time.',
      'A reference is an alias that must be bound; a pointer is a value that may be null. const on a reference parameter documents that the function will not modify the object, and it is the default worth reaching for.',
      'Objects have lifetimes. Automatic objects die at the end of their scope, dynamic objects live until deleted, and RAII ties a resource to an object so the destructor releases it. Manual new/delete is a last resort in modern C++.',
      'A class is an invariant plus operations that preserve it. Constructors establish the invariant, public members expose only what callers need, and const member functions promise not to change the object.',
      'The standard library is part of the language in practice. vector, string, map and unordered_map cover most container needs, and algorithms such as sort and find replace hand-written loops.',
      'Undefined behaviour is not “it works on my machine”. Reading past the end of an array, using a dangling reference or signed overflow gives the optimiser permission to do anything, so sanitizers and disciplined bounds matter.',
    ],
    modules: [
      {
        title: 'Compilation model',
        summary: 'How source becomes a program.',
        lessons: ['Preprocessing and headers', 'Compiling and linking', 'Build tools and warnings'],
      },
      {
        title: 'Types and memory',
        summary: 'Values, references and lifetimes.',
        lessons: ['Fundamental types and const', 'Pointers and references', 'Stack, heap and RAII'],
      },
      {
        title: 'Classes',
        summary: 'Invariants and interfaces.',
        lessons: ['Constructors and destructors', 'Encapsulation and const', 'Copy and move semantics'],
      },
      {
        title: 'Standard library',
        summary: 'Containers and algorithms you should not rewrite.',
        lessons: ['Sequence containers', 'Associative containers', 'Algorithms and iterators'],
      },
    ],
    bank: [
      {
        prompt: 'At which stage is an undefined function detected?',
        options: ['Preprocessing', 'Compilation', 'Linking', 'Runtime'],
        answer: 2,
        explanation: 'A declaration satisfies the compiler; the linker needs the definition.',
      },
      {
        prompt: 'What does RAII tie together?',
        options: ['A resource and an object lifetime', 'Two threads', 'A pointer and an array', 'Compilation and linking'],
        answer: 0,
        explanation: 'The destructor releases the resource when the object dies.',
      },
      {
        type: 'multi',
        prompt: 'Which are valid reasons to pass by const reference?',
        options: [
          'To avoid copying a large object',
          'To promise the caller the object is not modified',
          'To allow the function to reseat the reference',
          'To make the object immutable everywhere',
        ],
        answer: [0, 1],
        explanation: 'References cannot be reseated, and const applies only through that reference.',
      },
      {
        type: 'boolean',
        prompt: 'Reading past the end of a std::vector is undefined behaviour.',
        answer: true,
        explanation: 'operator[] does not check bounds; use at() when you need a check.',
      },
      {
        prompt: 'Which container keeps unique keys in sorted order?',
        options: ['std::vector', 'std::map', 'std::deque', 'std::list'],
        answer: 1,
        explanation: 'std::map is an ordered associative container; unordered_map is hashed.',
      },
      {
        prompt: 'What does a const member function promise?',
        options: [
          'It returns a constant',
          'It does not modify the object',
          'It cannot throw',
          'It runs at compile time',
        ],
        answer: 1,
        explanation: 'It is callable on a const object and must not change observable state.',
      },
      {
        type: 'short',
        prompt: 'Which keyword requests the compiler to check a condition at compile time?',
        answer: ['static_assert', 'static assert'],
        explanation: 'static_assert fails the build when the condition is false.',
      },
    ],
    practical: {
      title: 'A bounds-safe inventory class',
      brief:
        'Implement an Inventory class that stores items with quantities, rejects negative quantities, supports add/remove and prints a sorted report. No manual new/delete, and the build must run with warnings enabled.',
      objectives: ['Design a class with an invariant', 'Use standard containers', 'Handle invalid input without crashing'],
      deliverables: 'Source files plus the compiler command used and its output.',
      acceptedFiles: 'ZIP up to 5 MB or plain text source.',
      rubric: [
        { label: 'Correctness', points: 50 },
        { label: 'Invariant and error handling', points: 30 },
        { label: 'Builds cleanly with warnings', points: 20 },
      ],
    },
  },
  {
    id: 'networking-intro',
    title: 'Introduction to Computer Networking',
    category: 'Networking',
    difficulty: 'Beginner',
    hours: 10,
    access: 'free',
    certificate: 'free',
    summary: 'How devices address each other, switch frames and route packets.',
    description:
      'A foundation course on the ideas behind every network: layered models, addressing, switching, routing and the practical tools used to inspect traffic. It prepares members for the configuration course.',
    outcomes: [
      'Describe the role of each TCP/IP layer',
      'Convert between binary, decimal and CIDR notation',
      'Explain how a switch forwards a frame',
      'Explain how a router chooses a path',
      'Use ping, traceroute and a packet capture to investigate a problem',
    ],
    prerequisites: ['None'],
    theory: [
      'Networks are described in layers because each layer solves one problem and hands the result to the next. The TCP/IP model groups physical delivery, addressing, transport and applications, which is enough to reason about most incidents.',
      'An IP address identifies an interface, and a subnet mask divides the address into network and host parts. CIDR notation records that boundary as a prefix length; /24 means 24 bits of network.',
      'A switch forwards frames inside a broadcast domain using MAC addresses. It learns which port a source lives on and floods frames it has not yet mapped, which is why the first packet to a new host is seen everywhere.',
      'A router forwards packets between networks. It compares the destination against its routing table and picks the most specific match; a default route is simply the least specific entry.',
      'DNS, DHCP and ARP are the supporting cast. Names become addresses, addresses are leased, and IPv4 addresses are mapped to link-layer addresses before a frame can be sent.',
      'Troubleshooting follows the path. Confirm the local link, then addressing, then the default gateway, then name resolution, then the remote service. Each step eliminates a layer instead of guessing.',
    ],
    modules: [
      {
        title: 'Networks in context',
        summary: 'Models, media and the vocabulary of connectivity.',
        lessons: ['Why layering exists', 'LANs, WANs and the internet', 'Common hardware roles'],
      },
      {
        title: 'Addressing',
        summary: 'IPv4 addresses, masks and name resolution.',
        lessons: ['Binary and dotted decimal', 'Subnet masks and CIDR', 'DNS, DHCP and ARP'],
      },
      {
        title: 'Switching and routing',
        summary: 'How frames move locally and packets move globally.',
        lessons: ['Switch learning and flooding', 'Routing tables and default routes', 'NAT and private addresses'],
      },
      {
        title: 'The internet layer',
        summary: 'Transport protocols and the tools that inspect them.',
        lessons: ['TCP, UDP and ports', 'Ping, traceroute and captures', 'A structured troubleshooting method'],
      },
    ],
    bank: [
      {
        prompt: 'How many usable host addresses are in a /24 IPv4 subnet?',
        options: ['254', '255', '256', '512'],
        answer: 0,
        explanation: '256 addresses minus the network and broadcast addresses leaves 254.',
      },
      {
        prompt: 'What does a switch learn from a frame?',
        options: ['The destination port', 'The source MAC and its port', 'The routing table', 'The DNS name'],
        answer: 1,
        explanation: 'The source MAC is recorded against the ingress port.',
      },
      {
        type: 'multi',
        prompt: 'Which addresses are private per RFC 1918?',
        options: ['10.0.0.0/8', '172.16.0.0/12', '8.8.8.0/24', '192.168.0.0/16'],
        answer: [0, 1, 3],
        explanation: '8.8.8.8 is a public address operated by Google.',
      },
      {
        type: 'boolean',
        prompt: 'A default route is the most specific route in a routing table.',
        answer: false,
        explanation: 'It is the least specific match, used when nothing better exists.',
      },
      {
        prompt: 'Which protocol leases IP configuration to hosts?',
        options: ['DNS', 'ARP', 'DHCP', 'SMTP'],
        answer: 2,
        explanation: 'DHCP supplies addresses, masks, gateways and DNS servers.',
      },
      {
        prompt: 'What does traceroute reveal?',
        options: ['The hops a packet traverses', 'The password of a router', 'The switch MAC table', 'The DNS zone file'],
        answer: 0,
        explanation: 'Each responding router is a hop on the path.',
      },
      {
        type: 'short',
        prompt: 'Which protocol resolves an IP address to a MAC address on a local network?',
        answer: ['arp', 'ARP'],
        explanation: 'ARP maps a known IPv4 address to a link-layer address.',
      },
    ],
  },
  {
    id: 'net-config',
    title: 'Network Configuration Essentials',
    category: 'Networking',
    difficulty: 'Intermediate',
    hours: 16,
    access: 'partial',
    freeModules: 2,
    certificate: 'premium',
    summary: 'Configure switching and routing, then prove the configuration works.',
    description:
      'A hands-on configuration course using a simulated lab. Members build VLANs, configure trunk links, add static routes and diagnose a deliberately broken topology. The final certificate requires Premium.',
    outcomes: [
      'Access and secure a network device',
      'Create VLANs and assign access ports',
      'Configure and verify a trunk link',
      'Add and test static routes',
      'Locate a fault by eliminating layers',
    ],
    prerequisites: ['Introduction to Computer Networking'],
    theory: [
      'Configuration is a hypothesis about behaviour. Change one thing, verify it with a command that shows state, and record the result; a lab notebook is part of the skill.',
      'A VLAN is a broadcast domain, not a physical location. Access ports belong to one VLAN, trunk ports carry several with tags, and the native VLAN is the untagged traffic on a trunk.',
      'Routing between VLANs needs a layer-3 decision. Either the switch routes internally or a router with subinterfaces does it; the hosts still need a default gateway in the right subnet.',
      'Static routes are explicit and predictable. They do not adapt to failure, which makes them perfect for a small lab and a liability in a large network; the next hop must be reachable.',
      'Verification is layered. Link state, then addressing, then adjacency, then route presence, then end-to-end reachability. Skipping to the last step produces guesses instead of evidence.',
      'Documentation is part of configuration. Port maps, VLAN IDs, addressing plans and management addresses make a network supportable; without them every change is archaeology.',
    ],
    modules: [
      {
        title: 'Device access',
        summary: 'Getting in safely and reading the state.',
        lessons: ['Console and management access', 'Configuration modes and saving', 'Reading interface status'],
      },
      {
        title: 'VLANs',
        summary: 'Separating broadcast domains.',
        lessons: ['Creating VLANs and access ports', 'Trunks and tagging', 'Inter-VLAN routing'],
      },
      {
        title: 'Routing',
        summary: 'Reaching other networks.',
        lessons: ['Interface addressing', 'Static and default routes', 'Verifying the forwarding path'],
      },
      {
        title: 'Troubleshooting',
        summary: 'A repeatable method for broken labs.',
        lessons: ['Layer-by-layer checks', 'Common misconfigurations', 'Capturing evidence for a report'],
      },
    ],
    bank: [
      {
        prompt: 'What does an access port carry?',
        options: ['One VLAN untagged', 'All VLANs tagged', 'Only the native VLAN tagged', 'No VLAN'],
        answer: 0,
        explanation: 'Access ports belong to a single VLAN and send untagged frames.',
      },
      {
        prompt: 'Why does inter-VLAN routing require a layer-3 device?',
        options: ['VLANs are physical', 'Each VLAN is a separate broadcast domain', 'Switches cannot forward frames', 'Trunks block traffic'],
        answer: 1,
        explanation: 'Different subnets need a router or layer-3 switch to forward between them.',
      },
      {
        type: 'multi',
        prompt: 'Which are valid verification steps after adding a static route?',
        options: [
          'Check the routing table contains the prefix',
          'Ping the next hop',
          'Assume it works if the command was accepted',
          'Test end-to-end reachability',
        ],
        answer: [0, 1, 3],
        explanation: 'A command being accepted says nothing about whether the path works.',
      },
      {
        type: 'boolean',
        prompt: 'A trunk port tags frames for every VLAN it carries, except the native VLAN.',
        answer: true,
        explanation: 'The native VLAN is carried untagged by convention.',
      },
      {
        prompt: 'What should a port that connects to a workstation be configured as?',
        options: ['Trunk', 'Access', 'Routed', 'Disabled'],
        answer: 1,
        explanation: 'Workstations normally sit in one VLAN on an access port.',
      },
      {
        prompt: 'What does “saving the configuration” protect against?',
        options: ['Losing changes on reload', 'Packet loss', 'Duplicate MACs', 'DNS failure'],
        answer: 0,
        explanation: 'Unsaved running configuration disappears on restart.',
      },
      {
        type: 'short',
        prompt: 'Which command tests reachability to a single host by name or address?',
        answer: ['ping'],
        explanation: 'Ping sends an ICMP echo request and reports the reply time.',
      },
    ],
    practical: {
      title: 'Build a two-VLAN lab with routed access',
      brief:
        'In the provided simulator, create two VLANs, place hosts in each, configure a trunk to the router, and route between the VLAN subnets. Produce a port map and evidence that both hosts reach each other and the simulated internet.',
      objectives: ['Create and verify VLANs', 'Configure trunking', 'Route between subnets'],
      deliverables: 'Configuration extracts, a port map table and captured verification output.',
      acceptedFiles: 'TXT or PDF up to 5 MB.',
      rubric: [
        { label: 'VLAN and trunk correctness', points: 40 },
        { label: 'Routing', points: 30 },
        { label: 'Verification evidence', points: 30 },
      ],
    },
  },
  {
    id: 'cyber-fundamentals',
    title: 'Cybersecurity Fundamentals',
    category: 'Cybersecurity',
    difficulty: 'Beginner',
    hours: 12,
    access: 'free',
    certificate: 'free',
    summary: 'Threats, identity, defensive controls and the first hour of an incident.',
    description:
      'A defensive security foundation for every member, not only future specialists. It covers common attack patterns, access control, patching, backups, phishing and how to report an incident without making it worse.',
    outcomes: [
      'Recognise the most common attack patterns',
      'Explain authentication, authorisation and least privilege',
      'Apply patch, backup and configuration hygiene',
      'Identify a phishing message and respond correctly',
      'Follow an incident reporting process',
    ],
    prerequisites: ['None'],
    theory: [
      'Security is about reducing the chance and impact of bad events. Confidentiality, integrity and availability give a vocabulary for the impact; threats, vulnerabilities and risk give one for the cause.',
      'Most incidents begin with stolen credentials or an unpatched service. Phishing, password reuse and exposed management interfaces are boring and effective, which is why awareness and patching outperform exotic defences.',
      'Authentication proves an identity; authorisation decides what that identity may do. Least privilege keeps the blast radius of a stolen account small, and multi-factor authentication removes the value of a password alone.',
      'Backups are a control, not a chore. A backup is only useful if it is isolated, tested and restorable within the time the club can tolerate; an untested backup is a hope.',
      'Incident response starts with containment. Preserve evidence, disconnect only when necessary, tell the right person, and write down what you observed and when. Improvised clean-up destroys the information needed to fix the cause.',
      'Security is a process of small habits: updates applied, permissions reviewed, logs kept long enough to answer questions, and a named person who owns each system.',
    ],
    modules: [
      {
        title: 'Threat landscape',
        summary: 'What actually goes wrong and why.',
        lessons: ['Threats, vulnerabilities and risk', 'Phishing and social engineering', 'Malware and ransomware basics'],
      },
      {
        title: 'Identity and access',
        summary: 'Who you are and what you may do.',
        lessons: ['Authentication and MFA', 'Authorisation and least privilege', 'Password and session hygiene'],
      },
      {
        title: 'Defending systems',
        summary: 'Controls that work in a small organisation.',
        lessons: ['Patching and configuration', 'Backups and recovery', 'Logging and monitoring'],
      },
      {
        title: 'Responding to incidents',
        summary: 'The first hour, done in the right order.',
        lessons: ['Recognising an incident', 'Containment and evidence', 'Reporting and follow-up'],
      },
    ],
    bank: [
      {
        prompt: 'What does least privilege mean?',
        options: [
          'Everyone is an administrator',
          'An identity gets only the access it needs',
          'Passwords are shared',
          'Logs are disabled',
        ],
        answer: 1,
        explanation: 'Limiting permissions limits the damage a compromised account can do.',
      },
      {
        prompt: 'Which control most reduces the value of a stolen password?',
        options: ['A longer password', 'Multi-factor authentication', 'A password hint', 'Saving it in the browser'],
        answer: 1,
        explanation: 'MFA requires a second factor the attacker does not have.',
      },
      {
        type: 'multi',
        prompt: 'Which are signs of a phishing message?',
        options: [
          'Urgency and a threat of loss',
          'A mismatched sender domain',
          'A request for your password',
          'A plain-text signature from a known colleague',
        ],
        answer: [0, 1, 2],
        explanation: 'Urgency, domain mismatch and credential requests are classic indicators.',
      },
      {
        type: 'boolean',
        prompt: 'An untested backup is a reliable recovery plan.',
        answer: false,
        explanation: 'A restore must be tested, otherwise the backup may be unusable.',
      },
      {
        prompt: 'What is the first priority during an incident?',
        options: ['Reinstall everything', 'Contain and preserve evidence', 'Post on social media', 'Delete the logs'],
        answer: 1,
        explanation: 'Containment limits damage and evidence makes the response possible.',
      },
      {
        prompt: 'Why is patching a security control?',
        options: ['It changes the UI', 'It removes known vulnerabilities', 'It increases storage', 'It resets passwords'],
        answer: 1,
        explanation: 'Most exploited flaws already have a vendor fix available.',
      },
      {
        type: 'short',
        prompt: 'What does the “A” in CIA triad stand for?',
        answer: ['availability'],
        explanation: 'Confidentiality, integrity and availability.',
      },
    ],
    practical: {
      title: 'Incident report for a simulated phishing attempt',
      brief:
        'A demo mailbox contains a suspicious message. Identify the indicators, decide on containment, and write a short incident report with timeline, evidence, impact and follow-up actions.',
      objectives: ['Identify indicators', 'Choose proportionate containment', 'Write an evidence-based report'],
      deliverables: 'A one-page report with the quoted indicators and the actions taken.',
      acceptedFiles: 'PDF or TXT up to 2 MB.',
      rubric: [
        { label: 'Indicator analysis', points: 40 },
        { label: 'Containment decisions', points: 30 },
        { label: 'Report clarity', points: 30 },
      ],
    },
  },
  {
    id: 'ethical-hacking',
    title: 'Ethical Hacking Foundations',
    category: 'Cybersecurity',
    difficulty: 'Advanced',
    hours: 20,
    access: 'premium',
    certificate: 'premium',
    summary: 'Authorised testing: scoping, reconnaissance, web checks and reporting.',
    description:
      'An advanced course for members moving toward security testing. Every exercise runs against a deliberately vulnerable demo target supplied with the course. The course begins and ends with authorisation.',
    outcomes: [
      'Explain written authorisation and scope boundaries',
      'Perform passive and active reconnaissance on a permitted target',
      'Test a web application for common injection and access-control flaws',
      'Document a finding with reproduction steps and impact',
      'Recommend proportionate remediation',
    ],
    prerequisites: ['Cybersecurity Fundamentals', 'Introduction to Computer Networking'],
    theory: [
      'Authorisation is the difference between testing and a crime. A scope document names the targets, the time window, the permitted techniques and the emergency contact; anything outside it is out of bounds, even if it is reachable.',
      'Reconnaissance starts passively. Public records, certificate transparency and search engines can reveal exposure without touching the target, and they are usually enough to decide where to look.',
      'A web application is a conversation between a browser and a server. Inputs become queries, headers, filenames and templates; a finding exists when crafted input changes behaviour in a way the designer did not intend.',
      'Access control bugs are the most common serious finding. Testing means asking whether a lower-privileged identity can reach a higher-privileged function by changing an identifier, a method or a path.',
      'A finding without reproduction steps is an opinion. Record the request, the response, the account used and the exact steps; the report is the deliverable, not the exploit.',
      'Remediation advice should be proportionate and specific: validate on the server, parameterise queries, deny by default, and add a regression test that would have caught the issue.',
    ],
    modules: [
      {
        title: 'Legal and scope',
        summary: 'Testing only where you are allowed.',
        lessons: ['Authorisation and rules of engagement', 'Scope documents and boundaries', 'Handling sensitive data'],
      },
      {
        title: 'Reconnaissance',
        summary: 'Understanding the target before touching it.',
        lessons: ['Passive information gathering', 'Mapping the attack surface', 'Recording evidence'],
      },
      {
        title: 'Web application testing',
        summary: 'Common flaws on a safe demo target.',
        lessons: ['Injection and validation', 'Broken access control', 'Authentication and session issues'],
      },
      {
        title: 'Reporting',
        summary: 'Turning observations into a useful document.',
        lessons: ['Writing a clear finding', 'Risk and impact', 'Remediation and retesting'],
      },
    ],
    bank: [
      {
        prompt: 'What makes a security test authorised?',
        options: ['A verbal agreement', 'A written scope from the system owner', 'The tester’s good intentions', 'A public tool'],
        answer: 1,
        explanation: 'Testing needs explicit, documented permission covering the targets and techniques.',
      },
      {
        prompt: 'Which is passive reconnaissance?',
        options: ['Port scanning the target', 'Reading public certificate records', 'Sending crafted requests', 'Exploiting a login form'],
        answer: 1,
        explanation: 'Passive gathering uses public information without touching the target.',
      },
      {
        type: 'multi',
        prompt: 'What belongs in a finding?',
        options: ['Reproduction steps', 'Affected account and URL', 'Impact assessment', 'The tester’s opinion of the developer'],
        answer: [0, 1, 2],
        explanation: 'A finding is evidence plus impact; personal commentary is not useful.',
      },
      {
        type: 'boolean',
        prompt: 'If a host responds inside the network, it is automatically in scope.',
        answer: false,
        explanation: 'Scope is defined by the authorisation document, not reachability.',
      },
      {
        prompt: 'Which flaw lets a user read another user’s record by changing an id?',
        options: ['Broken access control', 'Slow page load', 'Missing alt text', 'Weak typography'],
        answer: 0,
        explanation: 'The server fails to check that the record belongs to the requester.',
      },
      {
        prompt: 'What is the best first remediation for SQL injection?',
        options: ['Hide error messages', 'Parameterise queries', 'Rename the table', 'Block the tester'],
        answer: 1,
        explanation: 'Parameterised queries separate data from SQL structure.',
      },
      {
        type: 'short',
        prompt: 'What document defines permitted targets and techniques?',
        answer: ['scope', 'scope document', 'rules of engagement'],
        explanation: 'The scope (or rules of engagement) sets the legal and technical boundaries.',
      },
    ],
    practical: {
      title: 'Test and report on the demo web target',
      brief:
        'Using only the supplied demo application in its sandbox, find at least two issues: one access-control weakness and one input-handling weakness. Write a finding for each with evidence and remediation.',
      objectives: ['Stay inside scope', 'Reproduce findings deterministically', 'Write actionable remediation'],
      deliverables: 'A report with two findings, reproduction steps, evidence and severity.',
      acceptedFiles: 'PDF up to 5 MB.',
      rubric: [
        { label: 'Accuracy of findings', points: 40 },
        { label: 'Evidence and reproduction', points: 30 },
        { label: 'Remediation quality', points: 30 },
      ],
    },
  },
  {
    id: 'fullstack',
    title: 'Full-Stack Web Development',
    category: 'Web Development',
    difficulty: 'Advanced',
    hours: 24,
    access: 'partial',
    freeModules: 2,
    certificate: 'premium',
    summary: 'A front end, an API, authentication and a production-minded deployment.',
    description:
      'A capstone web course that connects the pieces: component architecture, server endpoints, data validation, sessions, authorisation and deployment. Work happens in a local stack, never against club production.',
    outcomes: [
      'Structure a front end into components with clear state ownership',
      'Design and validate API endpoints',
      'Implement session-based authentication safely',
      'Enforce authorisation on the server',
      'Deploy and observe an application',
    ],
    prerequisites: ['JavaScript Fundamentals', 'Python Fundamentals'],
    theory: [
      'A full-stack application is two programs with a contract. The contract — paths, methods, payloads, status codes and errors — is the thing that must stay stable while either side changes.',
      'State ownership decides where bugs live. Server data belongs to the server; the client caches it, and the cache must be invalidated on writes. Copying server data into several component states creates drift.',
      'Validation is a server responsibility. The browser may validate for convenience, but every endpoint must reject malformed input independently, and the error shape must be consistent enough for the client to display.',
      'Sessions are identifiers, not data. The server stores the session, the cookie carries an opaque id with HttpOnly and SameSite attributes, and the client never needs to read the identity out of storage.',
      'Authorisation is separate from authentication. An authenticated request still needs a check that this user may perform this action on this record; that check belongs where the data is read.',
      'Deployment is part of the feature. Configuration comes from the environment, logs answer questions, migrations run deliberately, and the health of the app is observable without a developer attached.',
    ],
    modules: [
      {
        title: 'Frontend architecture',
        summary: 'Components, routing and state.',
        lessons: ['Component boundaries', 'Routing and layouts', 'Data fetching and caching'],
      },
      {
        title: 'APIs and data',
        summary: 'A contract both sides can trust.',
        lessons: ['Designing endpoints', 'Validation and error shapes', 'Pagination and filtering'],
      },
      {
        title: 'Authentication',
        summary: 'Sessions without leaks.',
        lessons: ['Session cookies and CSRF', 'Authorisation checks', 'Password storage expectations'],
      },
      {
        title: 'Deployment',
        summary: 'Running it where people can use it.',
        lessons: ['Environment configuration', 'Migrations and backups', 'Logging and health checks'],
      },
    ],
    bank: [
      {
        prompt: 'Where should authorisation be enforced?',
        options: ['Only in the browser', 'On the server, where data is read', 'In CSS', 'In the router'],
        answer: 1,
        explanation: 'Client checks are convenience; the server must decide.',
      },
      {
        prompt: 'What makes a session cookie safer?',
        options: ['HttpOnly and SameSite', 'A shorter name', 'Storing JSON in it', 'Reading it with JavaScript'],
        answer: 0,
        explanation: 'HttpOnly blocks script access; SameSite limits cross-site sending.',
      },
      {
        type: 'multi',
        prompt: 'Which belong in an API contract?',
        options: ['Paths and methods', 'Error status codes and shapes', 'Payload schemas', 'The developer’s editor theme'],
        answer: [0, 1, 2],
        explanation: 'The contract covers requests, responses and failures.',
      },
      {
        type: 'boolean',
        prompt: 'Client-side validation removes the need for server-side validation.',
        answer: false,
        explanation: 'Any client can be bypassed; the server must validate.',
      },
      {
        prompt: 'Why is copied server data in component state risky?',
        options: ['It uses memory', 'It can drift from the source', 'It cannot be displayed', 'It breaks CSS'],
        answer: 1,
        explanation: 'Two copies update at different times, producing stale screens.',
      },
      {
        prompt: 'What should a failed validation response include?',
        options: ['A stack trace', 'Field-level details in a consistent shape', 'An empty body', 'A redirect'],
        answer: 1,
        explanation: 'Consistent, structured errors let the client show useful messages.',
      },
      {
        type: 'short',
        prompt: 'Which HTTP method should create a new resource?',
        answer: ['post', 'POST'],
        explanation: 'POST creates; PUT replaces a known resource.',
      },
    ],
    practical: {
      title: 'Ship a small authenticated application',
      brief:
        'Build a two-page application with a login, a protected list and a create form. The API must validate input, enforce ownership on the server and return consistent errors. Provide a README with run and deploy steps.',
      objectives: ['Separate client and server concerns', 'Implement session auth', 'Validate and authorise on the server'],
      deliverables: 'Repository archive, README, and a short note on the data model.',
      acceptedFiles: 'ZIP up to 10 MB.',
      rubric: [
        { label: 'Working flows', points: 40 },
        { label: 'Server validation and authorisation', points: 35 },
        { label: 'README and deployability', points: 25 },
      ],
    },
  },
  {
    id: 'uiux',
    title: 'UI/UX and Product Design',
    category: 'Design',
    difficulty: 'Intermediate',
    hours: 14,
    access: 'partial',
    freeModules: 2,
    certificate: 'premium',
    summary: 'Research, structure, interaction and a design system that survives handoff.',
    description:
      'A product design course for members who build interfaces. It covers lightweight research, information architecture, interaction states, accessibility and the tokens and components that keep a product consistent.',
    outcomes: [
      'Turn a vague request into a testable problem statement',
      'Structure a flow before drawing screens',
      'Design empty, loading, error and success states',
      'Run a basic accessibility review',
      'Build reusable components and tokens',
    ],
    prerequisites: ['HTML and CSS Foundations'],
    theory: [
      'Design starts with a decision, not a screen. A problem statement names the person, the situation and the outcome, which makes it possible to say whether a design worked.',
      'Research does not require a laboratory. Five short conversations with the people who will use the product reveal more than a survey of strangers, provided the questions are about behaviour rather than opinions.',
      'Information architecture is the shape of the product. Grouping, naming and hierarchy determine whether people can find things; navigation is the visible part of that decision.',
      'Interfaces are systems of states. Every list has empty and full versions, every action has pending and failed versions, and every permission has a denied version. Designing only the happy path ships the exceptions to users.',
      'Accessibility is a design constraint like any other. Contrast, target size, focus order and text alternatives are decided in the mock-up, not patched in the stylesheet.',
      'A design system is a contract between design and engineering. Tokens carry decisions, components carry behaviour, and documentation explains when not to use them.',
    ],
    modules: [
      {
        title: 'Research',
        summary: 'Understanding the problem before the solution.',
        lessons: ['Problem statements', 'Lightweight interviews', 'Synthesis and evidence'],
      },
      {
        title: 'Information architecture',
        summary: 'Structure people can navigate.',
        lessons: ['Grouping and naming', 'Flows and hierarchy', 'Navigation patterns'],
      },
      {
        title: 'Interaction design',
        summary: 'States, feedback and errors.',
        lessons: ['State inventories', 'Forms and validation', 'Feedback and confirmation'],
      },
      {
        title: 'Design systems',
        summary: 'Consistency that scales.',
        lessons: ['Tokens and type scales', 'Components and variants', 'Handoff and documentation'],
      },
    ],
    bank: [
      {
        prompt: 'What makes a problem statement testable?',
        options: ['It names a screen', 'It names a person, situation and outcome', 'It lists colours', 'It mentions a framework'],
        answer: 1,
        explanation: 'A clear outcome allows the design to be evaluated.',
      },
      {
        prompt: 'Which states are most often forgotten?',
        options: ['The success state', 'Empty, loading and error states', 'The button hover', 'The logo'],
        answer: 1,
        explanation: 'Happy-path-only design leaves the exceptions undefined.',
      },
      {
        type: 'multi',
        prompt: 'Which are accessibility decisions made in design?',
        options: ['Colour contrast', 'Touch target size', 'Backend validation', 'Focus order'],
        answer: [0, 1, 3],
        explanation: 'Validation is an engineering concern; the rest are designed.',
      },
      {
        type: 'boolean',
        prompt: 'A design system is only a component library.',
        answer: false,
        explanation: 'It also carries tokens, rules, documentation and usage guidance.',
      },
      {
        prompt: 'What is a design token?',
        options: ['A named design decision', 'A login credential', 'A test case', 'A brand mascot'],
        answer: 0,
        explanation: 'Tokens name values such as colour, spacing and type so they can be reused.',
      },
      {
        prompt: 'Why interview about behaviour instead of opinions?',
        options: ['It is faster', 'Behaviour is more reliable evidence', 'Opinions are illegal', 'It avoids consent'],
        answer: 1,
        explanation: 'What people did is stronger evidence than what they say they prefer.',
      },
      {
        type: 'short',
        prompt: 'What do we call a small set of screens used to test a flow quickly?',
        answer: ['prototype'],
        explanation: 'A prototype makes a flow testable before implementation.',
      },
    ],
    practical: {
      title: 'Redesign a club form flow',
      brief:
        'Choose one existing club form. Document three problems with evidence, redesign the flow with all states, and provide a component inventory with the tokens used.',
      objectives: ['Evidence-based problem statement', 'Complete state coverage', 'Reusable component decisions'],
      deliverables: 'A PDF or Figma export with before/after screens and a state inventory.',
      acceptedFiles: 'PDF or PNG up to 10 MB.',
      rubric: [
        { label: 'Evidence and problem framing', points: 30 },
        { label: 'State coverage', points: 40 },
        { label: 'System thinking', points: 30 },
      ],
    },
  },
  {
    id: 'graphic-design',
    title: 'Graphic Design Essentials',
    category: 'Design',
    difficulty: 'Beginner',
    hours: 10,
    access: 'free',
    certificate: 'free',
    summary: 'Composition, type, colour and a small set of brand assets done properly.',
    description:
      'A practical introduction to visual design for club materials: posters, social cards and certificates. It focuses on legibility, hierarchy and producing files that other people can actually use.',
    outcomes: [
      'Apply contrast, alignment, repetition and proximity deliberately',
      'Pair typefaces and set readable text',
      'Use colour with enough contrast',
      'Export print and screen files correctly',
      'Produce a small, consistent brand asset set',
    ],
    prerequisites: ['None'],
    theory: [
      'Composition is the arrangement of attention. Contrast says what matters first, alignment creates order, repetition creates consistency and proximity groups related things. These four decisions do most of the work.',
      'Type carries the message before it is read. Size, weight, line length and line height decide whether a poster is legible at three metres and whether a paragraph is comfortable at thirty centimetres.',
      'Colour is a system, not a preference. A small palette with a defined primary, neutral range and one accent is easier to apply consistently than a collection of favourite colours.',
      'Contrast is measurable. Text needs enough luminance difference from its background; decorative colour choices that fail contrast make an otherwise attractive design unusable.',
      'Export settings belong to the medium. Screen work needs sRGB and reasonable compression; print needs sufficient resolution and the printer’s colour expectations, and both need sensible file naming.',
      'A brand asset set is a kit, not a single logo file. It includes clear space, a monochrome version, type rules and usage examples so other members can produce consistent material without asking.',
    ],
    modules: [
      {
        title: 'Visual fundamentals',
        summary: 'The four decisions behind every layout.',
        lessons: ['Contrast and hierarchy', 'Alignment and the grid', 'Repetition and proximity'],
      },
      {
        title: 'Type',
        summary: 'Setting text people can read.',
        lessons: ['Type anatomy and pairing', 'Size, leading and measure', 'Hierarchy with type alone'],
      },
      {
        title: 'Layout',
        summary: 'Composition for screen and print.',
        lessons: ['Posters and social formats', 'Multi-column layouts', 'Exporting for the medium'],
      },
      {
        title: 'Brand assets',
        summary: 'A kit other people can use.',
        lessons: ['Logo clear space and variants', 'Palette and type rules', 'Handing over a usable kit'],
      },
    ],
    bank: [
      {
        prompt: 'Which principle groups related items together?',
        options: ['Proximity', 'Rotation', 'Saturation', 'Kerning'],
        answer: 0,
        explanation: 'Placing related items close together signals their relationship.',
      },
      {
        prompt: 'What does line height affect?',
        options: ['Colour accuracy', 'Reading comfort', 'File size', 'Print margins'],
        answer: 1,
        explanation: 'Adequate leading keeps lines from crowding each other.',
      },
      {
        type: 'multi',
        prompt: 'Which belong in a brand asset kit?',
        options: ['Clear space rules', 'A monochrome logo', 'Type rules', 'A competitor’s logo'],
        answer: [0, 1, 2],
        explanation: 'A kit documents how the brand is applied by others.',
      },
      {
        type: 'boolean',
        prompt: 'Low-contrast text is acceptable if the layout is otherwise attractive.',
        answer: false,
        explanation: 'Text that cannot be read fails its purpose regardless of styling.',
      },
      {
        prompt: 'Which colour space is standard for screen output?',
        options: ['CMYK', 'sRGB', 'Pantone', 'LAB print'],
        answer: 1,
        explanation: 'Screens display sRGB; CMYK is for print workflows.',
      },
      {
        prompt: 'What is the main risk of using many typefaces?',
        options: ['Broken hierarchy and inconsistency', 'Slower internet', 'Higher resolution', 'Wrong file names'],
        answer: 0,
        explanation: 'Too many voices compete and weaken the hierarchy.',
      },
      {
        type: 'short',
        prompt: 'What do we call the space around a logo that must stay empty?',
        answer: ['clear space', 'clearspace'],
        explanation: 'Clear space protects the logo from competing elements.',
      },
    ],
    practical: {
      title: 'A poster and social card for a club workshop',
      brief:
        'Design one A3 poster and one square social card for the same fictional workshop. They must share a clear hierarchy and palette, use at most two typefaces, and include exported files plus a short note on your choices.',
      objectives: ['Apply the four composition principles', 'Keep type readable at both sizes', 'Export correct file formats'],
      deliverables: 'PDF poster, PNG social card and a short rationale.',
      acceptedFiles: 'ZIP up to 10 MB.',
      rubric: [
        { label: 'Hierarchy and composition', points: 40 },
        { label: 'Typography and legibility', points: 30 },
        { label: 'Export and consistency', points: 30 },
      ],
    },
  },
]

/* --------------------------------------------------------------- utilities */

const iso = (date: string) => new Date(date).toISOString()

const moduleDoc = (seed: CourseSeed, index: number) => {
  switch (seed.category) {
    case 'Programming':
      return seed.id === 'python' ? DOC.python : seed.id === 'cpp' ? DOC.cpp : DOC.js
    case 'Networking':
      return DOC.net
    case 'Cybersecurity':
      return DOC.cyber
    case 'Design':
      return DOC.design
    default:
      return index % 3 === 2 ? DOC.a11y : DOC.web
  }
}

function buildLessons(seed: CourseSeed, moduleIndex: number, module: SeedModule, moduleId: string): LmsLesson[] {
  const doc = moduleDoc(seed, moduleIndex)
  return module.lessons.map((title, lessonIndex) => {
    const theory = seed.theory[(moduleIndex * 3 + lessonIndex) % seed.theory.length]
    const next = seed.theory[(moduleIndex * 3 + lessonIndex + 1) % seed.theory.length]
    const kind: LmsLesson['kind'] =
      lessonIndex === 2 ? 'interactive' : moduleIndex === 1 && lessonIndex === 1 ? 'code' : moduleIndex === 3 && lessonIndex === 0 ? 'video' : 'reading'
    const lessonId = `${moduleId}-l${lessonIndex + 1}`
    return {
      id: lessonId,
      moduleId,
      title,
      kind,
      minutes: 12 + ((moduleIndex + lessonIndex) % 3) * 6,
      notes: [
        theory,
        `${title} is easier to keep in your head as a small checklist: what is the input, what changes, and how would you notice if it broke? ${next}`,
        `In the exercise for this lesson, work on a copy of the demo material. Write down the command or step you used and the result you saw; the recorded result is what makes the work reviewable.`,
      ],
      resources: [
        { label: doc.label, kind: 'Documentation', url: doc.url },
        lessonIndex === 2
          ? { label: 'Practice task sheet (demo download)', kind: 'Practice', url: '#' }
          : { label: 'Lesson notes (demo download)', kind: 'Download', url: '#' },
      ],
      knowledgeCheck: {
        prompt: seed.bank[(moduleIndex * 3 + lessonIndex) % seed.bank.length].prompt,
        options: seed.bank[(moduleIndex * 3 + lessonIndex) % seed.bank.length].options ?? ['True', 'False'],
        answer:
          typeof seed.bank[(moduleIndex * 3 + lessonIndex) % seed.bank.length].answer === 'number'
            ? (seed.bank[(moduleIndex * 3 + lessonIndex) % seed.bank.length].answer as number)
            : 0,
        explanation: seed.bank[(moduleIndex * 3 + lessonIndex) % seed.bank.length].explanation,
      },
    }
  })
}

type SeedModule = { title: string; summary: string; lessons: string[] }

function toQuestion(seed: SeedQuestion, id: string): Question {
  const type = seed.type ?? 'single'
  return {
    id,
    type,
    prompt: seed.prompt,
    options: seed.options,
    answer: seed.answer,
    explanation: seed.explanation,
  }
}

function buildCourse(seed: CourseSeed, index: number): Course {
  const modules: LmsModule[] = seed.modules.map((module, moduleIndex) => {
    const moduleId = `${seed.id}-m${moduleIndex + 1}`
    return {
      id: moduleId,
      courseId: seed.id,
      title: module.title,
      summary: module.summary,
      lessons: buildLessons(seed, moduleIndex, module, moduleId),
    }
  })

  const bank = seed.bank.map((question, questionIndex) => ({ ...question, id: `${seed.id}-q${questionIndex + 1}` }))
  const moduleTest: Assessment = {
    id: `${seed.id}-test`,
    courseId: seed.id,
    moduleId: modules[1].id,
    title: 'Module 02 check',
    kind: 'module',
    passMark: 60,
    questions: bank.slice(0, 3).map((question, questionIndex) => toQuestion(question, `${seed.id}-test-q${questionIndex + 1}`)),
    timeLimitMin: 15,
    attemptLimit: 3,
    retakeDelayHours: 12,
    requiredForCertificate: false,
    afterModuleId: modules[1].id,
  }
  const final: Assessment = {
    id: `${seed.id}-final`,
    courseId: seed.id,
    title: 'Final assessment',
    kind: 'final',
    passMark: 70,
    questions: bank.slice(3).map((question, questionIndex) => toQuestion(question, `${seed.id}-final-q${questionIndex + 1}`)),
    timeLimitMin: 30,
    attemptLimit: 2,
    retakeDelayHours: 24,
    requiredForCertificate: true,
    afterModuleId: modules[3].id,
  }

  let practical: PracticalTask | undefined
  if (seed.practical) {
    practical = {
      id: `${seed.id}-practical`,
      courseId: seed.id,
      title: seed.practical.title,
      brief: seed.practical.brief,
      objectives: seed.practical.objectives,
      deliverables: seed.practical.deliverables,
      acceptedFiles: seed.practical.acceptedFiles,
      rubric: seed.practical.rubric,
      passMark: 60,
      requiredForCertificate: true,
      afterModuleId: modules[3].id,
    }
  }

  return {
    id: seed.id,
    title: seed.title,
    summary: seed.summary,
    description: seed.description,
    category: seed.category,
    difficulty: seed.difficulty,
    hours: seed.hours,
    access: seed.access,
    freeModules: seed.freeModules,
    certificate: seed.certificate,
    status: index === 11 ? 'published' : 'published',
    version: '1.0',
    outcomes: seed.outcomes,
    prerequisites: seed.prerequisites,
    modules,
    assessments: [moduleTest, final],
    practical,
    updatedAt: iso(`2026-0${(index % 9) + 1}-1${(index % 9) + 1}T09:00:00Z`),
    owner: 'KIUT Digital Club (demo curriculum)',
  }
}

/* ------------------------------------------------------------------ members */

const memberSeeds: Array<{
  name: string
  headline: string
  plan: 'free' | 'premium'
  visibility?: 'public' | 'private'
  streak?: number
  joined?: string
}> = [
  { name: 'Amina Juma', headline: 'Frontend learner · Byte Builders', plan: 'premium', streak: 9, joined: '2025-10-12' },
  { name: 'Joseph Mtei', headline: 'Full-stack builder · Byte Builders', plan: 'premium', streak: 21, joined: '2025-09-30' },
  { name: 'Halima Nyoni', headline: 'Security learner', plan: 'premium', streak: 6, joined: '2025-11-02' },
  { name: 'Grace Emmanuel', headline: 'Web development learner', plan: 'premium', streak: 4, joined: '2025-10-25' },
  { name: 'Baraka Kimaro', headline: 'New member · Software Engineering', plan: 'free', streak: 1, joined: '2026-11-12' },
  { name: 'Fatuma Ally', headline: 'Data science student', plan: 'free', streak: 3, joined: '2026-11-09' },
  { name: 'Neema Mwakyusa', headline: 'First-year IT student', plan: 'free', streak: 0, joined: '2026-11-14' },
  { name: 'Elias Mwansa', headline: 'Systems and networking', plan: 'premium', streak: 12, joined: '2025-08-19', visibility: 'private' },
  { name: 'Rehema Salum', headline: 'Alumna · design and data', plan: 'premium', streak: 0, joined: '2023-09-11' },
  { name: 'Ibrahim Kondo', headline: 'Alumnus · infrastructure', plan: 'premium', streak: 0, joined: '2022-10-03' },
  { name: 'Samuel Mwita', headline: 'Quizmaster · web track lead', plan: 'premium', streak: 18, joined: '2025-08-04' },
  { name: 'Daniel Mushi', headline: 'Club administrator', plan: 'premium', streak: 2, joined: '2024-01-15', visibility: 'private' },
  { name: 'Zainab Hamisi', headline: 'Design learner', plan: 'free', streak: 5, joined: '2026-02-08' },
  { name: 'Peter Magesa', headline: 'Networking learner', plan: 'free', streak: 2, joined: '2026-01-19' },
  { name: 'Asha Mkwawa', headline: 'Cybersecurity learner', plan: 'premium', streak: 8, joined: '2025-12-01' },
  { name: 'Frank Mwakyusa', headline: 'Programming learner', plan: 'free', streak: 0, joined: '2026-03-02' },
  { name: 'Jamila Said', headline: 'Web development learner', plan: 'free', streak: 6, joined: '2026-02-22' },
  { name: 'Kelvin Mwenda', headline: 'Game dev hobbyist', plan: 'premium', streak: 11, joined: '2026-01-05' },
  { name: 'Sarah Makame', headline: 'UI/UX learner', plan: 'free', streak: 4, joined: '2026-04-14' },
  { name: 'Yusuf Abdallah', headline: 'Full-stack learner', plan: 'free', streak: 3, joined: '2026-05-03' },
]

const members: LmsMember[] = memberSeeds.map((member, index) => ({
  id: `m${index + 1}`,
  name: member.name,
  email: `${member.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.org`,
  plan: member.plan,
  profileVisibility: member.visibility ?? 'public',
  streak: member.streak ?? 0,
  joinedAt: iso(`${member.joined}T08:00:00Z`),
  headline: member.headline,
}))

/* ------------------------------------------------------- learning activity */

/** Courses each demo learner has completed (all lessons + final assessment). */
const completions: Record<string, string[]> = {
  m1: ['web-foundations', 'html-css', 'networking-intro'],
  m2: ['python', 'cpp', 'net-config', 'ethical-hacking', 'fullstack'],
  m3: ['cyber-fundamentals', 'graphic-design'],
  m4: ['web-foundations', 'python', 'networking-intro'],
  m5: ['web-foundations'],
  m6: ['networking-intro'],
  m7: [],
  m8: ['html-css', 'graphic-design'],
  m9: ['javascript', 'uiux'],
  m10: ['net-config', 'ethical-hacking'],
  m11: ['web-foundations', 'html-css', 'python'],
  m12: [],
  m13: ['graphic-design'],
  m14: ['networking-intro'],
  m15: ['cyber-fundamentals', 'ethical-hacking'],
  m16: [],
  m17: ['html-css'],
  m18: ['javascript', 'cpp'],
  m19: ['uiux'],
  m20: ['python'],
}

/** Courses in progress, with the number of lessons each learner has opened. */
const inProgress: Record<string, string[]> = {
  m1: ['javascript', 'fullstack'],
  m2: ['uiux'],
  m3: ['ethical-hacking', 'javascript'],
  m4: ['html-css'],
  m5: [],
  m6: ['python'],
  m7: ['web-foundations', 'python'],
  m8: ['net-config'],
  m9: ['fullstack', 'graphic-design'],
  m10: ['fullstack'],
  m11: ['networking-intro'],
  m12: [],
  m13: ['uiux'],
  m14: ['net-config'],
  m15: ['fullstack'],
  m16: ['python'],
  m17: ['javascript'],
  m18: ['fullstack'],
  m19: ['graphic-design'],
  m20: ['web-foundations'],
}

const lessonsOf = (courses: Course[], courseId: string): string[] =>
  courses.find((course) => course.id === courseId)?.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)) ?? []

const masteryOffset = (memberIndex: number, courseId: string) => (memberIndex + courseId.length) % 4

function buildEnrollment(courses: Course[], memberId: string, memberIndex: number, courseId: string, complete: boolean): Enrollment {
  const course = courses.find((entry) => entry.id === courseId)!
  const lessons = lessonsOf(courses, courseId)
  const opened = complete ? lessons.length : Math.max(1, Math.min(lessons.length - 2, 3 + masteryOffset(memberIndex, courseId)))
  const completedLessonIds = lessons.slice(0, opened)
  const completedModuleIds = course.modules
    .filter((module) => module.lessons.every((lesson) => completedLessonIds.includes(lesson.id)))
    .map((module) => module.id)
  const day = 3 + ((memberIndex * 5 + courseId.length) % 25)
  const month = 1 + (memberIndex % 10)
  return {
    memberId,
    courseId,
    enrolledAt: iso(`2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T10:00:00Z`),
    completedLessonIds,
    completedModuleIds,
    completedAt: complete ? iso(`2026-${String(Math.min(11, month + 1)).padStart(2, '0')}-${String(day).padStart(2, '0')}T16:00:00Z`) : undefined,
  }
}

function buildCourseActivity(courses: Course[]) {
  const enrollments: Enrollment[] = []
  const attempts: LmsState['attempts'] = []
  const submissions: PracticalSubmission[] = []
  const certificates: Certificate[] = []
  let certificateNumber = 1

  members.forEach((member, memberIndex) => {
    const completed = completions[member.id] ?? []
    const enrolled = [...completed, ...(inProgress[member.id] ?? [])]
    enrolled.forEach((courseId) => {
      const course = courses.find((entry) => entry.id === courseId)
      if (!course) return
      const complete = completed.includes(courseId)
      enrollments.push(buildEnrollment(courses, member.id, memberIndex, courseId, complete))
      if (!complete) return

      course.assessments.forEach((assessment, assessmentIndex) => {
        const score = 78 + ((memberIndex * 7 + assessmentIndex * 5 + courseId.length) % 21)
        attempts.push({
          id: `att-${member.id}-${assessment.id}`,
          memberId: member.id,
          courseId,
          assessmentId: assessment.id,
          startedAt: iso(`2026-0${(memberIndex % 9) + 1}-12T14:00:00Z`),
          submittedAt: iso(`2026-0${(memberIndex % 9) + 1}-12T14:35:00Z`),
          score,
          passed: score >= assessment.passMark,
          answers: {},
        })
      })

      if (course.practical) {
        const states: SubmissionState[] = ['passed', 'passed', 'under_review', 'changes_requested']
        submissions.push({
          id: `sub-${member.id}-${course.id}`,
          memberId: member.id,
          courseId,
          practicalId: course.practical.id,
          submittedAt: iso(`2026-0${(memberIndex % 9) + 1}-18T09:00:00Z`),
          state: states[memberIndex % states.length],
          content: `Demo submission: ${course.practical.title}. Evidence files and a short explanation are attached for review.`,
          fileName: `${course.id}-submission-demo.zip`,
          grade: states[memberIndex % states.length] === 'passed' ? 82 + (memberIndex % 12) : undefined,
          feedback:
            states[memberIndex % states.length] === 'changes_requested'
              ? 'The submission is close. Add the verification evidence requested in the task brief and resubmit.'
              : states[memberIndex % states.length] === 'passed'
                ? 'Clear work with the required evidence. Passed against the published rubric.'
                : undefined,
          reviewer: states[memberIndex % states.length] === 'under_review' ? undefined : 'Daniel Mushi (demo reviewer)',
        })
      }

      const certifiable = course.certificate === 'free' || member.plan === 'premium'
      if (!certifiable) return
      const revoked = member.id === 'm8' && courseId === 'graphic-design'
      certificates.push({
        id: `KIUT-DC-DEMO-2026-${String(1000 + certificateNumber).padStart(4, '0')}`,
        memberId: member.id,
        memberName: member.name,
        courseId: course.id,
        courseTitle: course.title,
        courseVersion: course.version,
        issuedAt: iso(`2026-0${(memberIndex % 9) + 1}-2${(memberIndex % 8) + 1}T12:00:00Z`),
        status: revoked ? 'revoked' : 'valid',
        revokedAt: revoked ? iso('2026-08-14T10:20:00Z') : undefined,
        revokedReason: revoked ? 'Issued against a superseded course version during a demo reset test.' : undefined,
        revokedBy: revoked ? 'Daniel Mushi (demo administrator)' : undefined,
        verificationCode: `dc-${course.id.slice(0, 3)}-${String(1000 + certificateNumber).padStart(4, '0')}`,
      })
      certificateNumber += 1
    })

    /* Mixed attempt history: a failed practical-review course and a retake. */
    if (member.id === 'm3') {
      attempts.push({
        id: 'att-m3-ethical-fail',
        memberId: 'm3',
        courseId: 'ethical-hacking',
        assessmentId: 'ethical-hacking-final',
        startedAt: iso('2026-11-02T09:00:00Z'),
        submittedAt: iso('2026-11-02T09:30:00Z'),
        score: 54,
        passed: false,
        answers: {},
      })
    }
    if (member.id === 'm7') {
      submissions.push({
        id: 'sub-m7-web',
        memberId: 'm7',
        courseId: 'web-foundations',
        practicalId: 'web-foundations-practical',
        submittedAt: iso('2026-11-26T18:00:00Z'),
        state: 'submitted',
        content: 'First version of my profile page, published to a static host. Feedback welcome.',
        fileName: 'profile-page.zip',
      })
    }
  })

  return { enrollments, attempts, submissions, certificates }
}

/* ------------------------------------------------------------- achievements */

const achievementSeeds: Array<Omit<Achievement, 'id'>> = [
  { name: 'First Steps', description: 'Complete your first course.', group: 'Getting started', tier: 'bronze', points: 25, metric: 'courses', threshold: 1, active: true },
  { name: 'Profile Ready', description: 'Join a learning path and open your first lesson.', group: 'Getting started', tier: 'bronze', points: 15, metric: 'courses', threshold: 1, active: true },
  { name: 'Curious Mind', description: 'Complete three courses.', group: 'Course completion', tier: 'silver', points: 60, metric: 'courses', threshold: 3, active: true },
  { name: 'Course Collector', description: 'Complete five courses.', group: 'Course completion', tier: 'gold', points: 120, metric: 'courses', threshold: 5, active: true },
  { name: 'Certified Learner', description: 'Earn three certificates.', group: 'Certification', tier: 'silver', points: 80, metric: 'certificates', threshold: 3, active: true },
  { name: 'Credential Builder', description: 'Earn five certificates.', group: 'Certification', tier: 'gold', points: 150, metric: 'certificates', threshold: 5, active: true },
  { name: 'Perfect Execution', description: 'Score 100% on a final assessment.', group: 'Assessment performance', tier: 'gold', points: 100, metric: 'perfect', threshold: 1, active: true },
  { name: 'Above the Bar', description: 'Pass five assessments with distinction.', group: 'Assessment performance', tier: 'silver', points: 70, metric: 'perfect', threshold: 3, active: true },
  { name: 'Practical Pioneer', description: 'Pass your first practical assessment.', group: 'Practical work', tier: 'bronze', points: 40, metric: 'practicals', threshold: 1, active: true },
  { name: 'Hands-On', description: 'Pass three practical assessments.', group: 'Practical work', tier: 'silver', points: 90, metric: 'practicals', threshold: 3, active: true },
  { name: 'Steady Learner', description: 'Maintain a 7-day learning streak.', group: 'Consistency', tier: 'bronze', points: 30, metric: 'streak', threshold: 7, active: true },
  { name: 'Unstoppable', description: 'Maintain a 21-day learning streak.', group: 'Consistency', tier: 'gold', points: 140, metric: 'streak', threshold: 21, active: true },
  { name: 'Challenge Hunter', description: 'Complete ten warmup challenges.', group: 'Challenges', tier: 'silver', points: 75, metric: 'quizzes', threshold: 10, active: true },
  { name: 'Warmup Regular', description: 'Complete five warmup challenges.', group: 'Challenges', tier: 'bronze', points: 35, metric: 'quizzes', threshold: 5, title: 'Warmup Regular', active: true },
  { name: 'Quick Thinker', description: 'Complete a challenge in under five minutes.', group: 'Challenges', tier: 'bronze', points: 20, metric: 'quizzes', threshold: 3, active: true },
  { name: 'Project Builder', description: 'Complete three approved projects.', group: 'Projects', tier: 'silver', points: 85, metric: 'projects', threshold: 3, active: true },
  { name: 'First Commit', description: 'Complete your first approved project.', group: 'Projects', tier: 'bronze', points: 30, metric: 'projects', threshold: 1, active: true },
  { name: 'Competition Champion', description: 'Win a club competition.', group: 'Community', tier: 'gold', points: 200, metric: 'competitions', threshold: 1, title: 'Champion', active: true },
  { name: 'Competitor', description: 'Take part in three competitions.', group: 'Community', tier: 'bronze', points: 40, metric: 'competitions', threshold: 3, active: true },
  { name: 'Mentor Spirit', description: 'Help a new member complete their first course.', group: 'Community', tier: 'silver', points: 100, metric: 'projects', threshold: 2, title: 'Mentor', active: true },
  { name: 'Knowledge Collector', description: 'Earn 500 verified learning points.', group: 'Advanced milestones', tier: 'silver', points: 60, metric: 'points', threshold: 500, active: true },
  { name: 'Master Learner', description: 'Earn 1,500 verified learning points.', group: 'Advanced milestones', tier: 'gold', points: 180, metric: 'points', threshold: 1500, title: 'Master Learner', active: true },
  { name: 'Deep Diver', description: 'Complete every course in one learning path.', group: 'Advanced milestones', tier: 'gold', points: 160, metric: 'courses', threshold: 4, active: true },
  { name: 'Community Voice', description: 'Contribute to ten club discussions.', group: 'Community', tier: 'bronze', points: 25, metric: 'projects', threshold: 5, active: true },
]

const achievements: Achievement[] = achievementSeeds.map((achievement, index) => ({
  ...achievement,
  id: `ach-${String(index + 1).padStart(2, '0')}`,
}))

/* ---------------------------------------------------------- sessions etc. */

const sessions: LmsSession[] = [
  { id: 's1', title: 'React components clinic', topic: 'Web Development', date: '2026-12-04', time: '16:00–17:30', location: 'Computer Lab 2', instructor: 'Samuel Mwita', seats: 40, registered: 31, courseId: 'javascript', attendedBy: ['m1', 'm2'] },
  { id: 's2', title: 'Subnetting practice lab', topic: 'Networking', date: '2026-12-05', time: '15:00–17:00', location: 'KIUT Tech Lab', instructor: 'Ibrahim Kondo', seats: 24, registered: 19, courseId: 'networking-intro', attendedBy: ['m4', 'm14'] },
  { id: 's3', title: 'Threat modelling workshop', topic: 'Cybersecurity', date: '2026-12-08', time: '17:00–18:30', location: 'Seminar Room B', instructor: 'Daniel Mushi', seats: 30, registered: 27, courseId: 'cyber-fundamentals', attendedBy: ['m3'] },
  { id: 's4', title: 'Design critique evening', topic: 'Design', date: '2026-12-10', time: '18:00–19:30', location: 'Innovation Hub', instructor: 'Rehema Salum', seats: 20, registered: 14, courseId: 'uiux', attendedBy: [] },
  { id: 's5', title: 'Python data cleaning sprint', topic: 'Data & AI', date: '2026-12-12', time: '16:00–18:00', location: 'Computer Lab 1', instructor: 'Fatuma Ally', seats: 35, registered: 22, courseId: 'python', attendedBy: ['m6'] },
  { id: 's6', title: 'API security review', topic: 'Cybersecurity', date: '2026-12-15', time: '17:00–18:30', location: 'Seminar Room A', instructor: 'Halima Nyoni', seats: 25, registered: 12, courseId: 'fullstack', attendedBy: [] },
  { id: 's7', title: 'Git and collaboration basics', topic: 'Programming', date: '2026-12-17', time: '15:30–17:00', location: 'Computer Lab 2', instructor: 'Joseph Mtei', seats: 40, registered: 34, courseId: 'web-foundations', attendedBy: ['m5', 'm7'] },
  { id: 's8', title: 'Certificate portfolio session', topic: 'Career skills', date: '2026-12-19', time: '16:00–17:00', location: 'Online (demo)', instructor: 'Grace Emmanuel', seats: 60, registered: 41, attendedBy: [] },
]

const warmups: LmsWarmup[] = [
  { id: 'w1', title: 'HTTP status codes', courseId: 'web-foundations', difficulty: 'Beginner', questions: 8, points: 20, minutes: 6, completedBy: ['m1', 'm2', 'm4'] },
  { id: 'w2', title: 'Semantic elements', courseId: 'html-css', difficulty: 'Beginner', questions: 10, points: 25, minutes: 8, completedBy: ['m1', 'm4', 'm17'] },
  { id: 'w3', title: 'Flexbox alignment', courseId: 'html-css', difficulty: 'Beginner', questions: 8, points: 20, minutes: 6, completedBy: ['m4'] },
  { id: 'w4', title: 'Array methods', courseId: 'javascript', difficulty: 'Intermediate', questions: 12, points: 30, minutes: 10, completedBy: ['m9', 'm18'] },
  { id: 'w5', title: 'Closures and scope', courseId: 'javascript', difficulty: 'Intermediate', questions: 10, points: 30, minutes: 9, completedBy: ['m1'] },
  { id: 'w6', title: 'Promise chains', courseId: 'javascript', difficulty: 'Intermediate', questions: 10, points: 30, minutes: 9, completedBy: [] },
  { id: 'w7', title: 'Python slicing', courseId: 'python', difficulty: 'Beginner', questions: 8, points: 20, minutes: 6, completedBy: ['m2', 'm6', 'm20'] },
  { id: 'w8', title: 'Dictionary operations', courseId: 'python', difficulty: 'Beginner', questions: 10, points: 25, minutes: 8, completedBy: ['m4'] },
  { id: 'w9', title: 'Pointer arithmetic', courseId: 'cpp', difficulty: 'Advanced', questions: 8, points: 30, minutes: 10, completedBy: ['m2'] },
  { id: 'w10', title: 'RAII and destructors', courseId: 'cpp', difficulty: 'Advanced', questions: 10, points: 35, minutes: 12, completedBy: ['m18'] },
  { id: 'w11', title: 'CIDR conversion', courseId: 'networking-intro', difficulty: 'Beginner', questions: 10, points: 25, minutes: 8, completedBy: ['m4', 'm14'] },
  { id: 'w12', title: 'Switch learning', courseId: 'networking-intro', difficulty: 'Beginner', questions: 8, points: 20, minutes: 6, completedBy: ['m6'] },
  { id: 'w13', title: 'VLAN tagging', courseId: 'net-config', difficulty: 'Intermediate', questions: 10, points: 30, minutes: 9, completedBy: ['m10'] },
  { id: 'w14', title: 'Static route selection', courseId: 'net-config', difficulty: 'Intermediate', questions: 8, points: 25, minutes: 7, completedBy: [] },
  { id: 'w15', title: 'Phishing indicators', courseId: 'cyber-fundamentals', difficulty: 'Beginner', questions: 10, points: 20, minutes: 7, completedBy: ['m3', 'm15'] },
  { id: 'w16', title: 'Least privilege', courseId: 'cyber-fundamentals', difficulty: 'Beginner', questions: 8, points: 20, minutes: 6, completedBy: ['m15'] },
  { id: 'w17', title: 'Access control flaws', courseId: 'ethical-hacking', difficulty: 'Advanced', questions: 10, points: 35, minutes: 11, completedBy: ['m2', 'm15'] },
  { id: 'w18', title: 'Session security', courseId: 'fullstack', difficulty: 'Advanced', questions: 10, points: 30, minutes: 10, completedBy: [] },
  { id: 'w19', title: 'Contrast and hierarchy', courseId: 'graphic-design', difficulty: 'Beginner', questions: 8, points: 20, minutes: 6, completedBy: ['m13'] },
  { id: 'w20', title: 'Component states', courseId: 'uiux', difficulty: 'Intermediate', questions: 10, points: 25, minutes: 8, completedBy: ['m9'] },
]

const paths: LearningPath[] = [
  {
    id: 'path-web',
    title: 'Front-end foundations',
    summary: 'Start with the web platform, then add behaviour and a capstone build.',
    level: 'Beginner',
    hours: 46,
    courseIds: ['web-foundations', 'html-css', 'javascript', 'fullstack'],
  },
  {
    id: 'path-security',
    title: 'Defensive security track',
    summary: 'Networking context, defensive fundamentals and authorised testing.',
    level: 'Intermediate',
    hours: 58,
    courseIds: ['networking-intro', 'net-config', 'cyber-fundamentals', 'ethical-hacking'],
  },
  {
    id: 'path-python',
    title: 'Programming with Python',
    summary: 'A general-purpose programming base, from first scripts to data work.',
    level: 'Beginner',
    hours: 32,
    courseIds: ['python', 'javascript'],
  },
  {
    id: 'path-design',
    title: 'Product design studio',
    summary: 'Visual craft, product thinking and a portfolio-ready critique process.',
    level: 'Intermediate',
    hours: 24,
    courseIds: ['graphic-design', 'uiux'],
  },
]

/* ------------------------------------------------------------------- build */

const countQuizzes = (memberId: string) => warmups.filter((warmup) => warmup.completedBy.includes(memberId)).length

function memberMetrics(
  memberId: string,
  state: {
    courses: Course[]
    enrollments: Enrollment[]
    certificates: Certificate[]
    submissions: PracticalSubmission[]
    attempts: LmsState['attempts']
  },
) {
  const completedCourseIds = state.enrollments
    .filter((enrollment) => enrollment.memberId === memberId && enrollment.completedAt)
    .map((enrollment) => enrollment.courseId)
  const validCertificates = state.certificates.filter(
    (certificate) => certificate.memberId === memberId && certificate.status === 'valid',
  ).length
  return {
    courses: completedCourseIds.length,
    certificates: validCertificates,
    practicals: state.submissions.filter((submission) => submission.memberId === memberId && submission.state === 'passed').length,
    quizzes: countQuizzes(memberId),
    perfect: state.attempts.filter((attempt) => attempt.memberId === memberId && attempt.score === 100).length,
    streak: members.find((member) => member.id === memberId)?.streak ?? 0,
    competitions: memberId === 'm2' || memberId === 'm1' ? 3 : memberId === 'm3' ? 1 : 0,
    projects: memberId === 'm1' || memberId === 'm2' ? 2 : memberId === 'm4' ? 1 : 0,
    courseIds: completedCourseIds,
  }
}

function buildState(): LmsState {
  const courses = seeds.map(buildCourse)
  const { enrollments, attempts, submissions, certificates } = buildCourseActivity(courses)
  const ledger: PointTransaction[] = []
  const unlocks: LmsState['unlocks'] = []
  let ledgerNumber = 1
  let unlockNumber = 1

  const addEntry = (entry: Omit<PointTransaction, 'id' | 'createdAt'> & { at: string }) => {
    const { at, ...rest } = entry
    ledger.push({ ...rest, id: `pt-${String(ledgerNumber).padStart(3, '0')}`, createdAt: iso(at) })
    ledgerNumber += 1
  }

  const sortedMembers = members.filter((member) => member.id !== 'm12')

  sortedMembers.forEach((member, index) => {
    const metrics = memberMetrics(member.id, { courses, enrollments, certificates, submissions, attempts })

    /* Course completion and certificate rewards. */
    metrics.courseIds.forEach((courseId, courseIndex) => {
      addEntry({
        memberId: member.id,
        amount: 80,
        reason: `Course completed: ${courses.find((course) => course.id === courseId)?.title ?? courseId}`,
        kind: 'course',
        sourceId: `completion:${member.id}:${courseId}`,
        at: `2026-0${(index % 9) + 1}-1${(courseIndex % 8) + 1}T12:00:00Z`,
      })
    })
    certificates
      .filter((certificate) => certificate.memberId === member.id && certificate.status === 'valid')
      .forEach((certificate, certificateIndex) => {
        addEntry({
          memberId: member.id,
          amount: 120,
          reason: `Certificate issued: ${certificate.courseTitle}`,
          kind: 'certificate',
          sourceId: `certificate:${certificate.id}`,
          at: `2026-0${(index % 9) + 1}-2${(certificateIndex % 8) + 1}T13:00:00Z`,
        })
      })
    submissions
      .filter((submission) => submission.memberId === member.id && submission.state === 'passed')
      .forEach((submission) => {
        addEntry({
          memberId: member.id,
          amount: 60,
          reason: 'Practical assessment passed',
          kind: 'practical',
          sourceId: `practical:${submission.id}`,
          at: submission.submittedAt,
        })
      })
    warmups
      .filter((warmup) => warmup.completedBy.includes(member.id))
      .forEach((warmup) => {
        addEntry({
          memberId: member.id,
          amount: warmup.points,
          reason: `Warmup completed: ${warmup.title}`,
          kind: 'challenge',
          sourceId: `warmup:${warmup.id}:${member.id}`,
          at: '2026-09-18T17:00:00Z',
        })
      })
    if (metrics.competitions > 0) {
      addEntry({
        memberId: member.id,
        amount: 80,
        reason: 'Weekly challenge placement',
        kind: 'competition',
        sourceId: `competition:${member.id}:weekly-06`,
        at: '2026-11-16T18:00:00Z',
      })
    }
    if (metrics.projects > 0) {
      addEntry({
        memberId: member.id,
        amount: 50,
        reason: 'Approved project contribution',
        kind: 'project',
        sourceId: `project:${member.id}:first`,
        at: '2026-08-11T15:00:00Z',
      })
    }
  })

  /* Achievement rewards are evaluated against the verified, non-achievement total. */
  const verifiedPoints = (memberId: string) =>
    ledger.filter((entry) => entry.memberId === memberId).reduce((total, entry) => total + entry.amount, 0)

  sortedMembers.forEach((member, index) => {
    const metrics = memberMetrics(member.id, { courses, enrollments, certificates, submissions, attempts })
    const points = verifiedPoints(member.id)
    const values: Record<string, number> = {
      courses: metrics.courses,
      certificates: metrics.certificates,
      practicals: metrics.practicals,
      quizzes: metrics.quizzes,
      perfect: metrics.perfect,
      streak: metrics.streak,
      competitions: metrics.competitions,
      projects: metrics.projects,
      points,
    }
    achievements.forEach((achievement) => {
      if (!achievement.active) return
      if ((values[achievement.metric] ?? 0) < achievement.threshold) return
      if (achievement.id === 'ach-02' && metrics.courses < 1) return
      unlocks.push({
        memberId: member.id,
        achievementId: achievement.id,
        unlockedAt: iso(`2026-0${(index % 9) + 1}-2${(index % 7) + 1}T10:00:00Z`),
      })
      addEntry({
        memberId: member.id,
        amount: achievement.points,
        reason: `Achievement unlocked: ${achievement.name}`,
        kind: 'achievement',
        sourceId: `achievement:${achievement.id}:${member.id}`,
        at: `2026-0${(index % 9) + 1}-2${(index % 7) + 1}T10:05:00Z`,
      })
      unlockNumber += 1
    })
  })

  /* Two audited manual adjustments, including a reversal that keeps history. */
  addEntry({
    memberId: 'm2',
    amount: 40,
    reason: 'Demo adjustment: assisted with lab setup',
    kind: 'adjustment',
    sourceId: 'adjustment:demo-1',
    at: '2026-11-20T09:00:00Z',
  })
  addEntry({
    memberId: 'm5',
    amount: -20,
    reason: 'Reversal: duplicate warmup reward corrected',
    kind: 'adjustment',
    sourceId: 'adjustment:demo-2',
    at: '2026-11-21T09:00:00Z',
  })

  const notifications: LmsNotification[] = Array.from({ length: 20 }, (_, index) => {
    const member = members[index % members.length]
    const templates: Array<Omit<LmsNotification, 'id' | 'memberId' | 'at' | 'read'>> = [
      { title: 'New module unlocked', body: 'The next module in JavaScript Fundamentals is now open for you.', tone: 'info' },
      { title: 'Practical reviewed', body: 'Your practical submission has been reviewed. Open the task to read the feedback.', tone: 'success' },
      { title: 'Assessment reminder', body: 'Your final assessment attempt window closes in three days.', tone: 'warning' },
      { title: 'Certificate ready', body: 'A demo certificate was added to your learning record.', tone: 'success' },
    ]
    const template = templates[index % templates.length]
    return {
      ...template,
      id: `n-${index + 1}`,
      memberId: member.id,
      at: iso(`2026-11-${String((index % 27) + 1).padStart(2, '0')}T0${index % 9}:15:00Z`),
      read: index % 3 === 0,
    }
  })

  const audit: AuditEvent[] = [
    { id: 'aud-1', at: iso('2026-11-26T09:12:00Z'), actor: 'Daniel Mushi (demo administrator)', action: 'Practical graded', detail: 'Passed a networking practical submission against the published rubric.' },
    { id: 'aud-2', at: iso('2026-11-24T15:40:00Z'), actor: 'Daniel Mushi (demo administrator)', action: 'Certificate revoked', detail: 'Revoked a demo certificate issued against a superseded course version.' },
    { id: 'aud-3', at: iso('2026-11-20T09:00:00Z'), actor: 'Daniel Mushi (demo administrator)', action: 'Points adjusted', detail: 'Added 40 demo points with a reason recorded in the ledger.' },
    { id: 'aud-4', at: iso('2026-11-18T11:05:00Z'), actor: 'Daniel Mushi (demo administrator)', action: 'Course published', detail: 'Published version 1.0 of a demo course after curriculum review.' },
  ]

  return {
    version: 2,
    activeLearnerId: 'm1',
    courses,
    enrollments,
    attempts,
    submissions,
    certificates,
    achievements,
    unlocks,
    ledger,
    paths,
    members,
    sessions,
    warmups,
    notifications,
    audit,
  }
}

export const demoLmsSeed: LmsState = buildState()

export const demoLmsMembers = members
export const demoLmsPaths = paths
export const demoLmsSessions = sessions
export const demoLmsWarmups = warmups
export const demoLmsNotifications = demoLmsSeed.notifications
export const demoLmsCourseCount = demoLmsSeed.courses.length
