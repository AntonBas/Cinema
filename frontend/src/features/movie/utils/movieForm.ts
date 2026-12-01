import type {
  AgeRating,
  MovieAdminResponse,
} from "@/features/movie/types/movie";
import { toBackendFormat } from "@/utils/dateUtils";

export interface MovieFormData {
  title: string;
  trailerUrl: string;
  description: string;
  durationMinutes: number;
  releaseDate: Date | null;
  endShowingDate: Date | null;
  ageRating: AgeRating;
  selectedGenres: number[];
  selectedDirectors: number[];
  selectedScreenwriters: number[];
  selectedActors: number[];
  posterFile?: File;
  removePoster: boolean;
}

export const AGE_RATING_OPTIONS = [
  { value: "PEGI_3", label: "PEGI 3" },
  { value: "PEGI_7", label: "PEGI 7" },
  { value: "PEGI_12", label: "PEGI 12" },
  { value: "PEGI_16", label: "PEGI 16" },
  { value: "PEGI_18", label: "PEGI 18" },
];

export const TITLE_MAX_LENGTH = 50;
export const DESCRIPTION_MAX_LENGTH = 1000;

export const BACKEND_TO_FORM_FIELD: Record<string, string> = {
  genreIds: "selectedGenres",
  actorIds: "selectedActors",
  directorIds: "selectedDirectors",
  screenwriterIds: "selectedScreenwriters",
};

export const DURATION_MAX_MINUTES = 300;
const TRAILER_URL_PATTERN = /^https:\/\/\S+$/;

export const validateMovieForm = (
  formData: MovieFormData,
  isEdit: boolean,
): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!formData.posterFile && (!isEdit || formData.removePoster))
    errors.posterFile = "Poster is required";
  if (!formData.title.trim()) errors.title = "Title is required";
  if (!formData.trailerUrl.trim())
    errors.trailerUrl = "Trailer URL is required";
  else if (!TRAILER_URL_PATTERN.test(formData.trailerUrl.trim()))
    errors.trailerUrl = "Trailer must be a valid https:// URL";
  if (!formData.description.trim())
    errors.description = "Description is required";
  if (
    formData.durationMinutes < 1 ||
    formData.durationMinutes > DURATION_MAX_MINUTES
  )
    errors.durationMinutes = `Duration must be between 1 and ${DURATION_MAX_MINUTES} minutes`;
  if (!formData.releaseDate) errors.releaseDate = "Release date is required";
  if (!formData.endShowingDate)
    errors.endShowingDate = "End showing date is required";
  else if (
    formData.releaseDate &&
    formData.endShowingDate <= formData.releaseDate
  )
    errors.endShowingDate = "End showing date must be after release date";
  if (formData.selectedGenres.length === 0)
    errors.selectedGenres = "At least one genre is required";
  if (formData.selectedActors.length === 0)
    errors.selectedActors = "At least one cast member is required";
  if (formData.selectedDirectors.length === 0)
    errors.selectedDirectors = "At least one director is required";
  if (formData.selectedScreenwriters.length === 0)
    errors.selectedScreenwriters = "At least one screenwriter is required";
  return errors;
};

export const formatDateForInput = (date: Date | null): string =>
  date ? date.toISOString().split("T")[0] : "";

export const EMPTY_MOVIE_FORM: MovieFormData = {
  title: "",
  trailerUrl: "",
  description: "",
  durationMinutes: 0,
  releaseDate: null,
  endShowingDate: null,
  ageRating: "PEGI_12",
  selectedGenres: [],
  selectedDirectors: [],
  selectedScreenwriters: [],
  selectedActors: [],
  posterFile: undefined,
  removePoster: false,
};

export const toMovieFormData = (movie: MovieAdminResponse): MovieFormData => ({
  title: movie.title,
  trailerUrl: movie.trailerUrl,
  description: movie.description,
  durationMinutes: movie.durationMinutes,
  releaseDate: movie.releaseDate ? new Date(movie.releaseDate) : null,
  endShowingDate: movie.endShowingDate ? new Date(movie.endShowingDate) : null,
  ageRating: movie.ageRating,
  selectedGenres: movie.genres?.map((g) => g.id) || [],
  selectedDirectors: movie.directors?.map((d) => d.id) || [],
  selectedScreenwriters: movie.screenwriters?.map((s) => s.id) || [],
  selectedActors: movie.actors?.map((a) => a.id) || [],
  posterFile: undefined,
  removePoster: false,
});

const toBackendDate = (date: Date | null): string =>
  date ? toBackendFormat(formatDateForInput(date)) : "";

export const toMovieRequest = (formData: MovieFormData) => ({
  title: formData.title,
  trailerUrl: formData.trailerUrl,
  description: formData.description,
  durationMinutes: formData.durationMinutes,
  releaseDate: toBackendDate(formData.releaseDate),
  endShowingDate: toBackendDate(formData.endShowingDate),
  ageRating: formData.ageRating,
  genreIds: formData.selectedGenres,
  directorIds: formData.selectedDirectors,
  screenwriterIds: formData.selectedScreenwriters,
  actorIds: formData.selectedActors,
});
