import { config } from "dotenv";
// Load env vars from .env.local before initializing the DB
config({ path: ".env.local" });

async function main() {
  const { db } = await import("../lib/db/index");
  const { materials, schedules, tasks, courseSettings, users, notes } = await import("../lib/db/schema");
  const { eq } = await import("drizzle-orm");
  console.log("Starting mock data seeding for screenshots...");
  
  // Get the first user in the database
  const allUsers = await db.select().from(users).limit(1);
  
  if (allUsers.length === 0) {
    console.error("❌ No users found in the database. Please start the app and sign in at least once to create a user account.");
    process.exit(1);
  }
  
  const user = allUsers[0];
  console.log(`Seeding mock data for user: ${user.name || user.email}...`);

  // 1. Clear existing data for a clean slate
  console.log("Clearing existing data...");
  await db.delete(materials).where(eq(materials.userId, user.id));
  await db.delete(tasks).where(eq(tasks.userId, user.id));
  await db.delete(schedules).where(eq(schedules.userId, user.id));
  await db.delete(courseSettings).where(eq(courseSettings.userId, user.id));
  await db.delete(notes).where(eq(notes.userId, user.id));

  // Dates for tasks
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const tomorrowStr = tomorrow.toISOString().split("T")[0];
  const nextWeekStr = nextWeek.toISOString().split("T")[0];

  // 2. Seed Course Settings (Colors and Icons)
  console.log("Seeding Course Settings...");
  await db.insert(courseSettings).values([
    {
      userId: user.id,
      courseName: "Data Structures",
      color: "var(--primary)",
      icon: "Code2"
    },
    {
      userId: user.id,
      courseName: "Artificial Intelligence",
      color: "var(--danger)",
      icon: "BrainCircuit"
    },
    {
      userId: user.id,
      courseName: "Web Engineering",
      color: "var(--success)",
      icon: "Globe"
    }
  ]);

  // 3. Seed Materials
  console.log("Seeding Materials...");
  await db.insert(materials).values([
    {
      userId: user.id,
      title: "Binary Search Trees & AVL Trees",
      slug: "dsa-01-trees",
      semester: 4,
      course: "Data Structures",
      tags: "trees, algorithms",
      contentHtml: `<div class="materi-content">
  <h2>1. Introduction to AVL Trees</h2>
  <p>An AVL tree is a self-balancing Binary Search Tree (BST) where the difference between heights of left and right subtrees cannot be more than one for all nodes.</p>
  
  <div class="definisi">
    <h3>Balance Factor</h3>
    <p>The balance factor is calculated as:</p>
    $$BalanceFactor = Height(LeftSubtree) - Height(RightSubtree)$$
  </div>
  
  <h2>2. Time Complexity</h2>
  <p>Because the tree is balanced, the time complexity for fundamental operations is logarithmic:</p>
  <ul>
    <li>Search: $$O(\\log n)$$</li>
    <li>Insertion: $$O(\\log n)$$</li>
    <li>Deletion: $$O(\\log n)$$</li>
  </ul>
</div>`,
      isCompleted: true
    },
    {
      userId: user.id,
      title: "Graph Traversal Algorithms",
      slug: "dsa-02-graphs",
      semester: 4,
      course: "Data Structures",
      tags: "graphs, bfs, dfs",
      contentHtml: `<div class="materi-content"><h2>Graph Traversal</h2><p>Breadth-First Search (BFS) and Depth-First Search (DFS) are fundamental algorithms for searching a graph data structure.</p></div>`,
      isCompleted: false
    },
    {
      userId: user.id,
      title: "Neural Networks Fundamentals",
      slug: "ai-01-nn",
      semester: 4,
      course: "Artificial Intelligence",
      tags: "machine-learning, nn",
      contentHtml: `<div class="materi-content">
  <h2>1. Artificial Neuron (Perceptron)</h2>
  <p>A perceptron takes multiple inputs, multiplies them by weights, sums them up, and passes them through an activation function.</p>
  
  <div class="catatan">
    <h3>Mathematical Model</h3>
    <p>The output \\(y\\) of a single neuron is defined as:</p>
    $$y = f\\left( \\sum_{i=1}^{n} w_i x_i + b \\right)$$
    <p>Where \\(w_i\\) are weights, \\(x_i\\) are inputs, \\(b\\) is the bias, and \\(f\\) is the activation function.</p>
  </div>
  
  <h2>2. Common Activation Functions</h2>
  <ul>
    <li><strong>Sigmoid:</strong> $$\\sigma(x) = \\frac{1}{1 + e^{-x}}$$</li>
    <li><strong>ReLU:</strong> $$f(x) = \\max(0, x)$$</li>
  </ul>
</div>`,
      isCompleted: false
    },
    {
      userId: user.id,
      title: "React Server Components Architecture",
      slug: "web-01-rsc",
      semester: 4,
      course: "Web Engineering",
      tags: "react, nextjs",
      contentHtml: `<div class="materi-content">
  <h2>React Server Components (RSC)</h2>
  <p>Server components allow you to render HTML on the server before streaming it to the client, greatly reducing the JavaScript bundle size.</p>
  <pre><code>export default async function Page() {
  const data = await fetcher();
  return &lt;div&gt;{data.title}&lt;/div&gt;;
}</code></pre>
</div>`,
      isCompleted: false
    }
  ]);

  // 4. Seed Tasks
  console.log("Seeding Tasks...");
  await db.insert(tasks).values([
    {
      userId: user.id,
      title: "Implement AVL Tree balancing algorithm",
      deadline: tomorrowStr,
      priority: "High",
      subject: "Data Structures"
    },
    {
      userId: user.id,
      title: "Build a simple perceptron model in Python",
      deadline: nextWeekStr,
      priority: "Medium",
      subject: "Artificial Intelligence"
    },
    {
      userId: user.id,
      title: "Read Chapter 4 of Web Engineering textbook",
      deadline: nextWeekStr,
      priority: "Low",
      subject: "Web Engineering"
    }
  ]);

  // 5. Seed Schedules
  // Note: Day names must match the Indonesian keys (Senin, Selasa, etc.) 
  // as the database schema relies on them for grouping, but they will be 
  // translated automatically to English in the UI if the user's locale is English.
  console.log("Seeding Schedules...");
  await db.insert(schedules).values([
    {
      userId: user.id,
      day: "Senin",
      startTime: "08:00",
      endTime: "10:30",
      course: "Data Structures",
      lecturer: "Dr. Alan Turing",
      room: "Lab B1"
    },
    {
      userId: user.id,
      day: "Senin",
      startTime: "13:00",
      endTime: "15:00",
      course: "Artificial Intelligence",
      lecturer: "Dr. Geoffrey Hinton",
      room: "Room 402"
    },
    {
      userId: user.id,
      day: "Rabu",
      startTime: "10:00",
      endTime: "12:00",
      course: "Web Engineering",
      lecturer: "Prof. Tim Berners-Lee",
      room: "Lab C3"
    },
    {
      userId: user.id,
      day: "Kamis",
      startTime: "14:00",
      endTime: "16:00",
      course: "Artificial Intelligence",
      lecturer: "Dr. Geoffrey Hinton",
      room: "Room 402"
    }
  ]);

  // 6. Seed Notes
  console.log("Seeding Notes...");
  await db.insert(notes).values([
    {
      userId: user.id,
      slug: "dsa-01-trees",
      targetId: "block-dsa-01-trees-p-0",
      title: "Key property",
      content: "Important: The self-balancing property ensures that the tree operations never degrade to O(N) even in the worst case scenarios."
    },
    {
      userId: user.id,
      slug: "ai-01-nn",
      targetId: "block-ai-01-nn-p-0",
      title: "Biological Inspiration",
      content: "It's fascinating how early perceptron models tried to mimic actual biological neurons. I should read more about the history of this."
    }
  ]);

  console.log("✅ Seed complete! You can now start your dev server and take screenshots.");
  process.exit(0);
}

main().catch((e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
});
