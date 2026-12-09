import type { Difficulty } from '../shared/types';

export interface SeedQuizTemplate {
  topic: string;
  difficulty: Difficulty;
  source_text: string;
  questions: Array<{
    stem: string;
    options: [string, string, string, string];
    correct_index: number;
    explanation: string;
    source_excerpt: string;
  }>;
}

export const DEMO_STUDENT_EMAIL = 'student@smartquiz.edu';
export const DEMO_STUDENT_NAME = 'Aarav Mehta';

export const SEED_QUIZZES: SeedQuizTemplate[] = [
  {
    topic: 'Data Structures: Stacks & Queues',
    difficulty: 'Medium',
    source_text:
      'A stack is a linear data structure that follows the Last-In, First-Out (LIFO) principle, meaning the most recently inserted element is removed first. Core stack operations include push (adds an element to the top), pop (removes and returns the top element), and peek (inspects the top element without removing it). Both push and pop run in O(1) constant time when backed by an array or linked list. Function call management in programming languages uses a call stack to store active frames. In contrast, a queue follows the First-In, First-Out (FIFO) principle, where elements are inserted at the rear via enqueue and removed from the front via dequeue. Circular queues reuse freed array slots using modulo arithmetic to avoid wasted space.',
    questions: [
      {
        stem: 'Which ordering principle governs element removal in a stack?',
        options: [
          'Last-In, First-Out (LIFO)',
          'First-In, First-Out (FIFO)',
          'Smallest-Key-First',
          'Random Access Order',
        ],
        correct_index: 0,
        explanation:
          'A stack always removes the most recently added item first, which defines Last-In, First-Out (LIFO).',
        source_excerpt:
          'A stack is a linear data structure that follows the Last-In, First-Out (LIFO) principle.',
      },
      {
        stem: 'What does the peek operation on a stack do?',
        options: [
          'Removes the bottom element',
          'Inspects the top element without removing it',
          'Clears all stored stack frames',
          'Doubles the underlying array capacity',
        ],
        correct_index: 1,
        explanation:
          'Peek reads the value currently at the top of the stack while leaving the stack unchanged.',
        source_excerpt: 'peek (inspects the top element without removing it).',
      },
      {
        stem: 'What is the time complexity of push and pop in an array- or linked-list-backed stack?',
        options: ['O(log n)', 'O(n)', 'O(1)', 'O(n log n)'],
        correct_index: 2,
        explanation:
          'Push and pop only touch the top position, so both execute in constant O(1) time.',
        source_excerpt:
          'Both push and pop run in O(1) constant time when backed by an array or linked list.',
      },
      {
        stem: 'In a queue, where are new elements inserted?',
        options: [
          'At the front using pop',
          'At the rear using enqueue',
          'At the middle index',
          'At the top of the call stack',
        ],
        correct_index: 1,
        explanation:
          'Queues add new elements at the back (rear) via enqueue and remove them from the front via dequeue.',
        source_excerpt:
          'elements are inserted at the rear via enqueue and removed from the front via dequeue.',
      },
      {
        stem: 'Why are circular queues used with fixed-size arrays?',
        options: [
          'To sort elements automatically on insertion',
          'To reuse freed array slots using modulo arithmetic',
          'To convert FIFO behavior into LIFO behavior',
          'To eliminate the need for front and rear pointers',
        ],
        correct_index: 1,
        explanation:
          'Circular queues wrap indices around with modulo arithmetic so previously dequeued array slots are reused.',
        source_excerpt:
          'Circular queues reuse freed array slots using modulo arithmetic to avoid wasted space.',
      },
    ],
  },
  {
    topic: 'Database Normalization (1NF–BCNF)',
    difficulty: 'Medium',
    source_text:
      'Database normalization organizes relational tables to reduce data redundancy and prevent update, insertion, and deletion anomalies. First Normal Form (1NF) requires every table cell to hold atomic, indivisible values with no repeating groups. Second Normal Form (2NF) builds on 1NF by eliminating partial dependencies, meaning every non-key attribute must depend on the entire primary key rather than only part of a composite key. Third Normal Form (3NF) removes transitive dependencies so non-key attributes depend only on candidate keys and not on other non-key attributes. Boyce-Codd Normal Form (BCNF) strengthens 3NF by requiring that for every non-trivial functional dependency X -> Y, the determinant X must be a superkey.',
    questions: [
      {
        stem: 'What is the primary goal of database normalization?',
        options: [
          'To maximize duplicate rows for faster scans',
          'To reduce redundancy and prevent data anomalies',
          'To replace SQL tables with unstructured JSON documents',
          'To remove all primary keys from relational schemas',
        ],
        correct_index: 1,
        explanation:
          'Normalization structures relational tables so duplicate data is minimized and insert/update/delete anomalies are avoided.',
        source_excerpt:
          'Database normalization organizes relational tables to reduce data redundancy and prevent update, insertion, and deletion anomalies.',
      },
      {
        stem: 'Which requirement defines First Normal Form (1NF)?',
        options: [
          'All non-key attributes must depend on the whole composite key',
          'Every table cell must hold atomic values with no repeating groups',
          'Every determinant must be a superkey',
          'Tables cannot have foreign keys',
        ],
        correct_index: 1,
        explanation:
          '1NF requires atomic, single-valued cells and prohibits repeating lists inside a column.',
        source_excerpt:
          'First Normal Form (1NF) requires every table cell to hold atomic, indivisible values with no repeating groups.',
      },
      {
        stem: 'Which type of dependency does Second Normal Form (2NF) eliminate?',
        options: [
          'Partial dependencies on part of a composite key',
          'Self-referencing foreign keys',
          'Primary key uniqueness constraints',
          'Multi-table join indexes',
        ],
        correct_index: 0,
        explanation:
          '2NF requires non-key columns to depend on the entire composite primary key, eliminating partial dependencies.',
        source_excerpt:
          'Second Normal Form (2NF) builds on 1NF by eliminating partial dependencies.',
      },
      {
        stem: 'What does Third Normal Form (3NF) remove from a 2NF table?',
        options: [
          'Atomic attributes',
          'Transitive dependencies between non-key attributes',
          'Candidate keys',
          'Composite primary keys',
        ],
        correct_index: 1,
        explanation:
          '3NF ensures non-key attributes depend directly on candidate keys rather than indirectly through another non-key column.',
        source_excerpt:
          'Third Normal Form (3NF) removes transitive dependencies so non-key attributes depend only on candidate keys.',
      },
      {
        stem: 'In Boyce-Codd Normal Form (BCNF), what must be true for every non-trivial dependency X -> Y?',
        options: [
          'Y must be a composite key',
          'X must be a superkey',
          'X must contain only integers',
          'Y must be nullable',
        ],
        correct_index: 1,
        explanation:
          'BCNF requires the left-hand determinant X of every non-trivial functional dependency to be a superkey.',
        source_excerpt:
          'for every non-trivial functional dependency X -> Y, the determinant X must be a superkey.',
      },
    ],
  },
  {
    topic: 'Cellular Respiration & ATP Synthesis',
    difficulty: 'Easy',
    source_text:
      'Cellular respiration is the metabolic pathway cells use to convert biochemical energy from glucose into adenosine triphosphate (ATP). It begins with glycolysis in the cytoplasm, where one six-carbon glucose molecule is split into two pyruvate molecules, producing a net gain of 2 ATP and 2 NADH without requiring oxygen. Next, in the mitochondrial matrix, pyruvate oxidation and the citric acid cycle (Krebs cycle) release carbon dioxide and generate NADH and FADH2 electron carriers. Finally, oxidative phosphorylation along the inner mitochondrial membrane uses the electron transport chain and ATP synthase to produce roughly 28 to 34 ATP molecules, with oxygen serving as the final electron acceptor to form water.',
    questions: [
      {
        stem: 'Where inside the cell does glycolysis take place?',
        options: [
          'In the cytoplasm',
          'Inside the nucleus',
          'Along the outer cell wall',
          'Within the Golgi apparatus',
        ],
        correct_index: 0,
        explanation:
          'Glycolysis occurs in the cytoplasm and does not require oxygen to begin breaking down glucose.',
        source_excerpt: 'It begins with glycolysis in the cytoplasm.',
      },
      {
        stem: 'What is the net ATP yield produced directly by glycolysis per glucose molecule?',
        options: ['2 ATP', '12 ATP', '34 ATP', 'Zero ATP'],
        correct_index: 0,
        explanation:
          'Splitting one glucose into two pyruvate molecules during glycolysis yields a net gain of 2 ATP and 2 NADH.',
        source_excerpt: 'producing a net gain of 2 ATP and 2 NADH without requiring oxygen.',
      },
      {
        stem: 'Which gas is released during pyruvate oxidation and the citric acid cycle?',
        options: ['Nitrogen', 'Carbon dioxide', 'Hydrogen sulfide', 'Ozone'],
        correct_index: 1,
        explanation:
          'As pyruvate and acetyl groups are oxidized in the mitochondrial matrix, carbon dioxide is released as a byproduct.',
        source_excerpt:
          'pyruvate oxidation and the citric acid cycle (Krebs cycle) release carbon dioxide.',
      },
      {
        stem: 'What role does oxygen play at the end of the electron transport chain?',
        options: [
          'It splits glucose in the cytoplasm',
          'It acts as the final electron acceptor to form water',
          'It directly synthesizes pyruvate',
          'It blocks ATP synthase rotation',
        ],
        correct_index: 1,
        explanation:
          'Oxygen accepts low-energy electrons at the end of the chain and combines with protons to form water.',
        source_excerpt:
          'with oxygen serving as the final electron acceptor to form water.',
      },
      {
        stem: 'Which enzyme synthesizes the majority of ATP during oxidative phosphorylation?',
        options: ['Amylase', 'ATP synthase', 'DNA helicase', 'Rubisco'],
        correct_index: 1,
        explanation:
          'ATP synthase uses the proton gradient built by the electron transport chain across the inner mitochondrial membrane to generate ATP.',
        source_excerpt:
          'uses the electron transport chain and ATP synthase to produce roughly 28 to 34 ATP molecules.',
      },
    ],
  },
];
