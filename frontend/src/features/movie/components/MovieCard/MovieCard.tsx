import React, { useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { MovieCardResponse } from "@/features/movie/types/movie";
import { AgeRatingDisplay } from "@/features/movie/types/movie";
import { Button } from "@/components/ui/Button/Button";
import {
  DEFAULT_POSTER_URL,
  resolvePosterUrl,
} from "@/features/movie/utils/posterUrl";
import styles from "./MovieCard.module.css";

const AGE_RATING_COLORS: Record<string, string> = {
  PEGI_3: styles.ageBadgeGreen,
  PEGI_7: styles.ageBadgeBlue,
  PEGI_12: styles.ageBadgeYellow,
  PEGI_16: styles.ageBadgeOrange,
  PEGI_18: styles.ageBadgeRed,
};

interface MovieCardProps {
  movie: MovieCardResponse;
  eager?: boolean;
}

export const MovieCard: React.FC<MovieCardProps> = React.memo(
  ({ movie, eager }) => {
    const navigate = useNavigate();

    const posterUrl = useMemo(
      () => resolvePosterUrl(movie.posterUrl),
      [movie.posterUrl],
    );

    const handleImageError = useCallback(
      (e: React.SyntheticEvent<HTMLImageElement>) => {
        e.currentTarget.src = DEFAULT_POSTER_URL;
      },
      [],
    );

    const handleDetailsClick = useCallback(
      (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        navigate(`/movies/${movie.slug}`);
      },
      [navigate, movie.slug],
    );

    const ageRatingDisplay =
      AgeRatingDisplay[movie.ageRating] || movie.ageRating;
    const ageBadgeClass =
      AGE_RATING_COLORS[movie.ageRating] || styles.ageBadgeRed;

    return (
      <div className={styles.cardWrapper}>
        <Link to={`/movies/${movie.slug}`} className={styles.card}>
          <div className={styles.posterContainer}>
            <img
              src={posterUrl}
              alt={movie.title}
              className={styles.poster}
              loading={eager ? "eager" : "lazy"}
              onError={handleImageError}
            />
            <div className={styles.cornerInfo}>
              <div className={styles.durationBadge}>
                {movie.durationMinutes}m
              </div>
              <div className={`${styles.ageBadge} ${ageBadgeClass}`}>
                {ageRatingDisplay}
              </div>
            </div>
            <div className={styles.overlay}>
              <div className={styles.buttonContainer}>
                <Button
                  variant="primary"
                  size="medium"
                  onClick={handleDetailsClick}
                >
                  View Details
                </Button>
              </div>
            </div>
          </div>
          <div className={styles.content}>
            <h3 className={styles.title}>{movie.title}</h3>
          </div>
        </Link>
      </div>
    );
  },
);

MovieCard.displayName = "MovieCard";
