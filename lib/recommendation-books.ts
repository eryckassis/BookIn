import type { RecommendationBook } from "@/types/pdf"

/**
 * Static recommendation catalog (Phase-16).
 *
 * This is the single source of truth for both the `RecommendedBooksView`
 * and the `LikedBooksView` — so that a user's "Likes" and the engine's
 * recommendations are always consistent across views.
 *
 * Each book carries a stable `id` (used as the like key in the store),
 * its `genre` (drives the genre-based recommendation engine) and an
 * optional `synopsis` rendered on the PixelTransition reverse side.
 */

const COVER_SIZE = "w=400&h=600&fit=crop"

export const RECOMMENDATION_BOOKS: RecommendationBook[] = [
  /* ------------------------------ Science Fiction ----------------------- */
  {
    id: "r-1",
    title: "The Three-Body Problem",
    author: "Liu Cixin",
    genre: "Science Fiction",
    tagline: "Primeiro contato hard sci-fi",
    synopsis:
      "Uma astrofísica chinesa envia um sinal ao espaço e recebe, décadas depois, uma resposta assustadora de uma civilização em colapso.",
    cover: `https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?${COVER_SIZE}`,
  },
  {
    id: "r-2",
    title: "Hyperion",
    author: "Dan Simmons",
    genre: "Science Fiction",
    tagline: "Peregrinos rumo ao mistério",
    synopsis:
      "Sete peregrinos atravessam a galáxia rumo ao planeta Hyperion para enfrentar o Shrike — e contar, cada um, sua própria história.",
    cover: `https://images.unsplash.com/photo-1531072901881-d644216d4bf9?${COVER_SIZE}`,
  },
  {
    id: "r-3",
    title: "Project Hail Mary",
    author: "Andy Weir",
    genre: "Science Fiction",
    tagline: "Salvar o sistema solar, sozinho",
    synopsis:
      "Um professor de ciências acorda sozinho em uma nave interestelar sem memória — e com a tarefa de salvar toda a humanidade.",
    cover: `https://images.unsplash.com/photo-1589998059171-988d887df646?${COVER_SIZE}`,
  },
  {
    id: "r-4",
    title: "Neuromancer",
    author: "William Gibson",
    genre: "Science Fiction",
    tagline: "O marco zero do cyberpunk",
    synopsis:
      "Um hacker queimado recebe uma última chance em um trabalho que atravessa matrizes digitais e inteligências artificiais rebeldes.",
    cover: `https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?${COVER_SIZE}`,
  },
  /* --------------------------------- Fantasy ---------------------------- */
  {
    id: "r-5",
    title: "The Lies of Locke Lamora",
    author: "Scott Lynch",
    genre: "Fantasy",
    tagline: "Assaltantes elegantes em Camorr",
    synopsis:
      "Na cidade-canal de Camorr, uma gangue de ladrões refinados arma o maior golpe de suas vidas — até alguém decidir caçá-los.",
    cover: `https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?${COVER_SIZE}`,
  },
  {
    id: "r-6",
    title: "The Way of Kings",
    author: "Brandon Sanderson",
    genre: "Fantasy",
    tagline: "Épico de larga escala",
    synopsis:
      "Em um mundo varrido por tempestades, um soldado escravizado e uma estudiosa cruzam caminhos com antigos cavaleiros esquecidos.",
    cover: `https://images.unsplash.com/photo-1535905557558-afc4877a26fc?${COVER_SIZE}`,
  },
  {
    id: "r-7",
    title: "The Priory of the Orange Tree",
    author: "Samantha Shannon",
    genre: "Fantasy",
    tagline: "Dragões, rainhas e profecia",
    synopsis:
      "Quatro vozes — uma rainha, uma espiã, um dragoneiro e um alquimista — convergem para impedir o retorno de uma antiga sombra.",
    cover: `https://images.unsplash.com/photo-1525428607609-1a3d2a4a0b93?${COVER_SIZE}`,
  },
  {
    id: "r-8",
    title: "Piranesi",
    author: "Susanna Clarke",
    genre: "Fantasy",
    tagline: "A Casa infinita das marés",
    synopsis:
      "Piranesi vive na Casa — uma mansão labiríntica invadida por marés e estátuas. Mas ele talvez não esteja sozinho ali.",
    cover: `https://images.unsplash.com/photo-1519681393784-d120267933ba?${COVER_SIZE}`,
  },
  /* ------------------------------- Non-Fiction -------------------------- */
  {
    id: "r-9",
    title: "Thinking, Fast and Slow",
    author: "Daniel Kahneman",
    genre: "Non-Fiction",
    tagline: "Dois sistemas de pensamento",
    synopsis:
      "O Nobel de Economia apresenta os dois sistemas que governam nossas decisões — e por que tantas vezes eles nos traem.",
    cover: `https://images.unsplash.com/photo-1519682337058-a94d519337bc?${COVER_SIZE}`,
  },
  {
    id: "r-10",
    title: "The Code Breaker",
    author: "Walter Isaacson",
    genre: "Non-Fiction",
    tagline: "A era CRISPR",
    synopsis:
      "A biografia de Jennifer Doudna e a revolução do CRISPR — a ferramenta que está reescrevendo o código da vida.",
    cover: `https://images.unsplash.com/photo-1495446815901-a7297e633e8d?${COVER_SIZE}`,
  },
  {
    id: "r-11",
    title: "Stolen Focus",
    author: "Johann Hari",
    genre: "Non-Fiction",
    tagline: "Por que perdemos a atenção",
    synopsis:
      "Uma investigação sobre as doze forças — do algoritmo à poluição — que estão corroendo nossa capacidade de prestar atenção.",
    cover: `https://images.unsplash.com/photo-1544947950-fa07a98d237f?${COVER_SIZE}`,
  },
  {
    id: "r-12",
    title: "Guns, Germs, and Steel",
    author: "Jared Diamond",
    genre: "Non-Fiction",
    tagline: "Geografia, doenças e império",
    synopsis:
      "Por que algumas sociedades dominaram outras? Uma história ampla que cruza geografia, biologia e tecnologia.",
    cover: `https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?${COVER_SIZE}`,
  },
]

/**
 * Index books by id for O(1) lookups (used by the Liked view to resolve
 * the persisted id array into full book records).
 */
export const RECOMMENDATION_BOOK_BY_ID: Record<string, RecommendationBook> =
  RECOMMENDATION_BOOKS.reduce<Record<string, RecommendationBook>>((acc, b) => {
    acc[b.id] = b
    return acc
  }, {})

/**
 * Returns the list of available genres, in their appearance order. Used
 * by the engine when it needs to render genre section headers.
 */
export function uniqueGenres(books: RecommendationBook[] = RECOMMENDATION_BOOKS): string[] {
  const seen: string[] = []
  for (const b of books) if (!seen.includes(b.genre)) seen.push(b.genre)
  return seen
}
