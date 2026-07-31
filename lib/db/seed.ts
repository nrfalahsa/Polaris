import { db } from "./index";
import { materials, notes, schedules, tasks } from "./schema";
import { eq } from "drizzle-orm";

export async function seedUser(userId: string, locale: string = "id") {
  try {
    // Check if user already has materials to prevent duplicate seeding
    const existingMaterials = await db
      .select()
      .from(materials)
      .where(eq(materials.userId, userId))
      .limit(1);
    if (existingMaterials.length > 0) {
      // User already onboarded — nothing to seed.
      return;
    }

    const isEn = locale === "en";

    // 1. Seed Tutorial Material
    const materialTitle = isEn ? "Welcome to Polaris" : "Selamat Datang di Polaris";
    const materialSlug = isEn ? "material-01-welcome" : "materi-01-selamat-datang";
    const courseName = isEn ? "Tutorial" : "Tutorial";
    const contentHtml = isEn 
      ? `<div class="materi-content">
  <h2>Hello, Star Explorer! 🌟</h2>
  <p>Welcome to Polaris, your personal learning management system. This application is designed specifically to help you navigate course materials, organize schedules, and manage tasks efficiently.</p>

  <div class="definisi">
    <h3>What is a Personal Workspace?</h3>
    <p>Every data you create here (materials, schedules, tasks) <strong>can only be seen by you</strong>. No other users can access your notes.</p>
  </div>

  <h2>How to Use the Material Editor</h2>
  <p>You don't need to bother composing HTML manually. You can utilize <strong>AI like ChatGPT or Claude</strong> to summarize PDF files from your lecturers.</p>
  <ul>
    <li>Open ChatGPT / Claude.</li>
    <li>Open the <code>docs/ai-style-guide.md</code> file in this repository, and <em>copy-paste</em> the instructions as a prompt.</li>
    <li>Ask AI to summarize the lecturer's material, then copy the result.</li>
    <li>Press the "Create New Material" button in Polaris, and paste the result from the AI into the Editor.</li>
  </ul>

  <div class="catatan">
    <h3>Automatic Formula Feature</h3>
    <p>If the AI writes formulas using LaTeX format, our system will automatically convert them into beautiful formulas. Example:</p>
    $$\\int_a^b f(x)\\,dx = F(b) - F(a)$$
  </div>

  <h2>Explore Other Features</h2>
  <p>Don't forget to check the <strong>Class Schedule</strong> and <strong>Tasks (To-Do List)</strong> menus in the application navigation. We have added some sample (dummy) data there for you to explore.</p>
</div>`
      : `<div class="materi-content">
  <h2>Halo, Penjelajah Bintang! 🌟</h2>
  <p>Selamat datang di Polaris, sistem manajemen belajar personal Anda. Aplikasi ini didesain secara khusus untuk membantu Anda menavigasi materi kuliah, mengatur jadwal, dan mengelola tugas dengan efisien.</p>

  <div class="definisi">
    <h3>Apa itu Ruang Kerja Personal?</h3>
    <p>Setiap data yang Anda buat di sini (materi, jadwal, tugas) <strong>hanya bisa dilihat oleh Anda</strong>. Tidak ada pengguna lain yang dapat mengakses catatan Anda.</p>
  </div>

  <h2>Cara Menggunakan Editor Materi</h2>
  <p>Anda tidak perlu repot-repot menyusun HTML secara manual. Anda bisa memanfaatkan <strong>AI seperti ChatGPT atau Claude</strong> untuk merangkum file PDF dari dosen Anda.</p>
  <ul>
    <li>Buka ChatGPT / Claude.</li>
    <li>Buka file <code>docs/ai-style-guide.md</code> di repositori ini, dan <em>copy-paste</em> instruksinya sebagai prompt.</li>
    <li>Minta AI merangkum materi dosen, lalu salin hasilnya.</li>
    <li>Tekan tombol "Buat Materi Baru" di Polaris, dan tempel (paste) hasil dari AI tersebut ke dalam Editor.</li>
  </ul>

  <div class="catatan">
    <h3>Fitur Rumus Otomatis</h3>
    <p>Jika AI menulis rumus menggunakan format LaTeX, sistem kami akan langsung mengubahnya menjadi rumus cantik. Contoh:</p>
    $$\\int_a^b f(x)\\,dx = F(b) - F(a)$$
  </div>

  <h2>Jelajahi Fitur Lainnya</h2>
  <p>Jangan lupa untuk mengecek menu <strong>Jadwal Kuliah</strong> dan <strong>Tasks (To-Do List)</strong> di navigasi aplikasi Anda. Kami telah menambahkan beberapa contoh (dummy) data di sana untuk Anda pelajari.</p>
</div>`;

    await db.insert(materials).values({
      userId: userId,
      title: materialTitle,
      slug: materialSlug,
      semester: 1,
      course: courseName,
      tags: "tutorial, onboarding",
      contentHtml: contentHtml,
    });

    // 2. Seed Note for the tutorial material
    await db.insert(notes).values({
      userId: userId,
      slug: materialSlug,
      targetId: `block-${materialSlug}-p-0`,
      title: isEn ? "My First Note" : "Catatan Pertamaku",
      content: isEn 
        ? "This is your secret note on this material. You can use it to write down important reminders or just pour out your thoughts. Try adding a new note in another paragraph!"
        : "Ini adalah catatan rahasia Anda pada materi ini. Anda bisa menggunakannya untuk mencatat pengingat penting atau sekadar menulis uneg-uneg. Coba tambahkan catatan baru di paragraf lain!",
    });

    // 3. Seed Task
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const deadline = nextWeek.toISOString().split("T")[0]; // YYYY-MM-DD

    await db.insert(tasks).values({
      userId: userId,
      title: isEn ? "Try exploring Polaris features" : "Coba jelajahi fitur Polaris",
      deadline: deadline,
      priority: "Medium",
      subject: "Tutorial",
    });

    // 4. Seed Schedule
    await db.insert(schedules).values({
      userId: userId,
      course: isEn ? "System Introduction" : "Pengenalan Sistem",
      day: "Senin", // HARDCODED for db compatibility, translated on client
      startTime: "08:00",
      endTime: "10:00",
      room: isEn ? "Room A1" : "Ruang A1",
    });

  } catch (error) {
    console.error("[SEED ERROR] Failed to seed onboarding data:", error);
  }
}
