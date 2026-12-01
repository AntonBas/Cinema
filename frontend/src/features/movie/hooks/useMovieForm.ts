import React, { useCallback, useEffect, useState } from "react";
import type {
  MovieAdminResponse,
  MovieCreateRequest,
  MovieUpdateRequest,
} from "@/features/movie/types/movie";
import type { PersonResponse } from "@/features/movie/types/person";
import { useMovie } from "@/features/movie/hooks/useMovie";
import {
  BACKEND_TO_FORM_FIELD,
  EMPTY_MOVIE_FORM,
  toMovieFormData,
  toMovieRequest,
  validateMovieForm,
  type MovieFormData,
} from "@/features/movie/utils/movieForm";
import { resolvePosterUrl } from "@/features/movie/utils/posterUrl";
import { isApiErrorException } from "@/utils/apiErrorHandler";

type PersonField =
  "selectedActors" | "selectedDirectors" | "selectedScreenwriters";

export const useMovieForm = (
  movie: MovieAdminResponse | null | undefined,
  onSuccess: () => void,
) => {
  const { create, update, loading } = useMovie();
  const [formData, setFormData] = useState<MovieFormData>(EMPTY_MOVIE_FORM);
  const [persons, setPersons] = useState<Record<PersonField, PersonResponse[]>>(
    {
      selectedActors: [],
      selectedDirectors: [],
      selectedScreenwriters: [],
    },
  );
  const [posterPreview, setPosterPreview] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(
    () => () => {
      if (posterPreview.startsWith("blob:")) {
        URL.revokeObjectURL(posterPreview);
      }
    },
    [posterPreview],
  );

  useEffect(() => {
    if (!movie) return;
    setPersons({
      selectedActors: movie.actors || [],
      selectedDirectors: movie.directors || [],
      selectedScreenwriters: movie.screenwriters || [],
    });
    setFormData(toMovieFormData(movie));
    if (movie.posterUrl) {
      setPosterPreview(resolvePosterUrl(movie.posterUrl));
    }
  }, [movie]);

  const updateField = useCallback(
    <K extends keyof MovieFormData>(field: K, value: MovieFormData[K]) =>
      setFormData((prev) => ({ ...prev, [field]: value })),
    [],
  );

  const selectPoster = useCallback((file: File) => {
    setPosterPreview(URL.createObjectURL(file));
    setFormData((prev) => ({
      ...prev,
      posterFile: file,
      removePoster: false,
    }));
  }, []);

  const removePoster = useCallback(() => {
    setPosterPreview("");
    setFormData((prev) => ({
      ...prev,
      posterFile: undefined,
      removePoster: true,
    }));
  }, []);

  const toggleGenre = useCallback((genreId: number) => {
    setFormData((prev) => ({
      ...prev,
      selectedGenres: prev.selectedGenres.includes(genreId)
        ? prev.selectedGenres.filter((id) => id !== genreId)
        : [...prev.selectedGenres, genreId],
    }));
  }, []);

  const changePersons = useCallback(
    (field: PersonField, ids: number[], selected?: PersonResponse[]) => {
      if (selected) setPersons((prev) => ({ ...prev, [field]: selected }));
      setFormData((prev) => ({ ...prev, [field]: ids }));
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const validationErrors = validateMovieForm(formData, !!movie);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) return;

      const baseRequest = toMovieRequest(formData);

      try {
        const result = movie
          ? await update(movie.id, {
              ...baseRequest,
              posterFile: formData.posterFile,
              removePoster: formData.removePoster,
            } satisfies MovieUpdateRequest)
          : await create({
              ...baseRequest,
              posterFile: formData.posterFile as File,
            } satisfies MovieCreateRequest);

        if (result) {
          onSuccess();
        }
      } catch (err) {
        if (isApiErrorException(err) && err.isValidationError()) {
          const backendErrors = err.getValidationErrors();
          const mappedErrors: Record<string, string> = {};
          Object.entries(backendErrors).forEach(([field, message]) => {
            mappedErrors[BACKEND_TO_FORM_FIELD[field] || field] = message;
          });
          setErrors(mappedErrors);
        }
      }
    },
    [movie, formData, create, update, onSuccess],
  );

  return {
    formData,
    persons,
    posterPreview,
    errors,
    loading,
    updateField,
    selectPoster,
    removePoster,
    toggleGenre,
    changePersons,
    handleSubmit,
  };
};
