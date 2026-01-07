export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="mb-6 text-4xl font-bold">About LectureClip.ai</h1>
      <p className="mb-4 text-lg">
        LectureClip.ai is an innovative platform designed to transform video content into effective
        learning tools. My mission with this project was to facilitate students by providing
        AI-generated summaries, flashcards, and study aids that drastically improve the learning
        experience.
      </p>
      <h2 className="mb-4 text-2xl font-semibold">Author</h2>
      <p className="mb-4 text-lg">
        I´m Diego Trasobares, a passionate software developer from Spain that created LectureClip.ai
        as a final degree project. My goal is to help students make the most out of their video
        content by providing them with useful study materials.
      </p>

      <h2 className="mb-4 text-2xl font-semibold">Contact Me</h2>
      <p className="text-lg">
        If you have any questions about my project, feel free to reach out to me at{" "}
        <a href="mailto:diegotrasobares@uoc.edu" className="text-blue-600 hover:underline">
          diegotrasobares@uoc.edu.
        </a>
        <br></br>
        Thanks :)
      </p>
    </div>
  );
}
