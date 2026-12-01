import React, { useEffect } from "react";
import type {
  MovieAdminResponse,
  AgeRating,
} from "@/features/movie/types/movie";
import { useGenre } from "@/features/movie/hooks/useGenre";
import { useMovieForm } from "@/features/movie/hooks/useMovieForm";
import {
  AGE_RATING_OPTIONS,
  DESCRIPTION_MAX_LENGTH,
  DURATION_MAX_MINUTES,
  TITLE_MAX_LENGTH,
  formatDateForInput,
} from "@/features/movie/utils/movieForm";
import { getCinemaToday } from "@/utils/dateUtils";
import { GenreSearchList } from "./GenreSearchList/GenreSearchList";
import { PosterUpload } from "./PosterUpload/PosterUpload";
import { PersonField } from "./PersonField/PersonField";
import { Button } from "@/components/ui/Button/Button";
import { Modal } from "@/components/ui/Modal/Modal";
import { Input } from "@/components/ui/Input/Input";
import { Select } from "@/components/ui/Select/Select";
import { Textarea } from "@/components/ui/Textarea/Textarea";
import styles from "./MovieForm.module.css";

interface MovieFormProps {
  movie?: MovieAdminResponse | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export const MovieForm: React.FC<MovieFormProps> = React.memo(
  ({ movie, onSuccess, onCancel }) => {
    const { allGenres, getAllOptions: getAllGenres } = useGenre();
    const {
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
    } = useMovieForm(movie, onSuccess);

    useEffect(() => {
      getAllGenres();
    }, [getAllGenres]);

    const titleRemaining = TITLE_MAX_LENGTH - formData.title.length;
    const descriptionRemaining =
      DESCRIPTION_MAX_LENGTH - formData.description.length;

    return (
      <Modal
        isOpen={true}
        onClose={onCancel}
        title={movie ? "Edit Movie" : "Add New Movie"}
        size="large"
      >
        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <PosterUpload
            preview={posterPreview}
            required={!movie}
            error={errors.posterFile}
            onSelect={selectPoster}
            onRemove={removePoster}
          />

          <div className={styles.formGroup}>
            <Input
              type="text"
              label="Title"
              required
              value={formData.title}
              onChange={(value) => updateField("title", value)}
              placeholder="Enter movie title"
              maxLength={TITLE_MAX_LENGTH}
              autoFocus={!movie}
              error={errors.title}
            />
            <div
              className={`${styles.charCount} ${titleRemaining < 10 ? styles.warning : ""}`}
            >
              {titleRemaining} characters remaining
            </div>
          </div>

          <div className={styles.formGroup}>
            <Input
              type="url"
              label="Trailer URL"
              required
              value={formData.trailerUrl}
              onChange={(value) => updateField("trailerUrl", value)}
              placeholder="https://www.youtube.com/watch?v=..."
              pattern="https://.*"
              error={errors.trailerUrl}
            />
          </div>

          <div className={styles.formGroup}>
            <Textarea
              label="Description"
              required
              value={formData.description}
              onChange={(value) => updateField("description", value)}
              rows={4}
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder="Describe the movie plot, characters, and key elements"
              error={errors.description}
            />
            <div
              className={`${styles.charCount} ${descriptionRemaining < 100 ? styles.warning : ""}`}
            >
              {descriptionRemaining} characters remaining
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <Input
                type="number"
                label="Duration (minutes)"
                required
                value={
                  formData.durationMinutes
                    ? formData.durationMinutes.toString()
                    : ""
                }
                onChange={(value) =>
                  updateField("durationMinutes", parseInt(value) || 0)
                }
                min="1"
                max={DURATION_MAX_MINUTES}
                placeholder="e.g., 120"
                error={errors.durationMinutes}
              />
            </div>
            <div className={styles.formGroup}>
              <Select
                label="Age Rating"
                required
                options={AGE_RATING_OPTIONS}
                value={formData.ageRating}
                onChange={(value) =>
                  updateField("ageRating", value as AgeRating)
                }
                error={errors.ageRating}
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <Input
                type="date"
                label="Release Date"
                required
                value={formatDateForInput(formData.releaseDate)}
                onChange={(value) =>
                  updateField("releaseDate", value ? new Date(value) : null)
                }
                min={movie ? undefined : getCinemaToday()}
                error={errors.releaseDate}
              />
            </div>
            <div className={styles.formGroup}>
              <Input
                type="date"
                label="End Showing Date"
                required
                value={formatDateForInput(formData.endShowingDate)}
                onChange={(value) =>
                  updateField("endShowingDate", value ? new Date(value) : null)
                }
                min={formatDateForInput(formData.releaseDate) || undefined}
                error={errors.endShowingDate}
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <span className={styles.label}>
              Genres <span className={styles.required}>*</span>
            </span>
            <GenreSearchList
              genres={allGenres}
              selectedIds={formData.selectedGenres}
              onChange={toggleGenre}
            />
            {errors.selectedGenres && (
              <div className={styles.errorText}>{errors.selectedGenres}</div>
            )}
          </div>

          <PersonField
            label="Actors"
            role="ACTOR"
            placeholder="Search actors or add new..."
            selectedIds={formData.selectedActors}
            selectedPersons={persons.selectedActors}
            error={errors.selectedActors}
            onChange={(ids, selected) =>
              changePersons("selectedActors", ids, selected)
            }
          />

          <PersonField
            label="Directors"
            role="DIRECTOR"
            placeholder="Search directors or add new..."
            selectedIds={formData.selectedDirectors}
            selectedPersons={persons.selectedDirectors}
            error={errors.selectedDirectors}
            onChange={(ids, selected) =>
              changePersons("selectedDirectors", ids, selected)
            }
          />

          <PersonField
            label="Screenwriters"
            role="SCREENWRITER"
            placeholder="Search screenwriters or add new..."
            selectedIds={formData.selectedScreenwriters}
            selectedPersons={persons.selectedScreenwriters}
            error={errors.selectedScreenwriters}
            onChange={(ids, selected) =>
              changePersons("selectedScreenwriters", ids, selected)
            }
          />

          <div className={styles.actions}>
            <Button
              type="button"
              variant="cancel"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={loading}
            >
              {movie ? "Save Changes" : "Create Movie"}
            </Button>
          </div>
        </form>
      </Modal>
    );
  },
);

MovieForm.displayName = "MovieForm";
