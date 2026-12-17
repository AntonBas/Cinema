import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { useAuth } from "@/context/AuthContext";
import type { PromotionResponse } from "@/features/promotion/types/promotion";
import { formatDateRange } from "@/utils/formatters";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner/LoadingSpinner";
import { buildLoginPath } from "@/utils/authRedirect";
import styles from "./Promotions.module.css";

interface PromotionsProps {
  promotions: PromotionResponse[];
  loading?: boolean;
  onClaim?: (promotionId: number, title: string) => Promise<void>;
  claimedPromotionIds?: number[];
}

const AUTO_PLAY_INTERVAL = 5000;

const getInitialItemsToShow = () => {
  return window.innerWidth <= 768 ? 1 : 3;
};

export const Promotions: React.FC<PromotionsProps> = ({
  promotions,
  loading,
  onClaim,
  claimedPromotionIds = [],
}) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [claimingId, setClaimingId] = useState<number | null>(null);
  const [itemsToShow, setItemsToShow] = useState(getInitialItemsToShow);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setItemsToShow(window.innerWidth <= 768 ? 1 : 3);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const maxIndex = Math.max(0, promotions.length - itemsToShow);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [maxIndex]);

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  useEffect(() => {
    if (isHovered || loading || promotions.length <= itemsToShow) return;

    timerRef.current = window.setInterval(nextSlide, AUTO_PLAY_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isHovered, loading, promotions.length, itemsToShow, nextSlide]);

  const handleClaim = async (promotionId: number, title: string) => {
    if (!isAuthenticated || claimingId) return;
    setClaimingId(promotionId);
    try {
      await onClaim?.(promotionId, title);
    } finally {
      setClaimingId(null);
    }
  };

  if (loading) {
    return (
      <section className={styles.section}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Special Offers</h2>
          </div>
          <LoadingSpinner text="Loading offers..." />
        </div>
      </section>
    );
  }

  if (!promotions.length) return null;

  const showCarousel = promotions.length > itemsToShow;
  const visiblePromotions = showCarousel
    ? promotions.slice(currentIndex, currentIndex + itemsToShow)
    : promotions;
  const isClaimed = (id: number) => claimedPromotionIds.includes(id);

  return (
    <section
      className={styles.section}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Special Offers</h2>
        </div>

        <div className={styles.carouselContainer}>
          {showCarousel && (
            <Button
              variant="outline"
              size="small"
              className={styles.navButton}
              onClick={prevSlide}
              aria-label="Previous"
            >
              <ChevronLeft size={20} />
            </Button>
          )}

          <div className={styles.carouselWrapper}>
            <div
              className={`${styles.promotionsGrid} ${!showCarousel ? styles.promotionsGridCentered : ""}`}
            >
              {visiblePromotions.map((promo) => {
                const expired = promo.status === "EXPIRED";
                const claimable = promo.status === "ACTIVE";
                const claimed = isClaimed(promo.id);
                const isClaiming = claimingId === promo.id;

                return (
                  <div
                    key={promo.id}
                    className={`${styles.promoCard} ${expired ? styles.expired : ""} ${claimed ? styles.claimed : ""}`}
                  >
                    <div className={styles.promoContent}>
                      <h3 className={styles.promoTitle}>{promo.title}</h3>
                      {promo.description && (
                        <p className={styles.promoDescription}>
                          {promo.description}
                        </p>
                      )}
                      <div className={styles.promoDetails}>
                        <span className={styles.bonusPoints}>
                          +{promo.bonusPoints} points
                        </span>
                        {promo.startDate && promo.endDate && (
                          <span className={styles.promoDate}>
                            {formatDateRange(promo.startDate, promo.endDate)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className={styles.promoFooter}>
                      {isAuthenticated && onClaim && (
                        <Button
                          variant={claimed ? "success" : "primary"}
                          size="medium"
                          onClick={() => handleClaim(promo.id, promo.title)}
                          disabled={!claimable || claimed || isClaiming}
                          loading={isClaiming}
                        >
                          {claimed && <Check size={16} />}
                          {claimed
                            ? "Claimed"
                            : expired
                              ? "Expired"
                              : claimable
                                ? "Claim"
                                : "Coming Soon"}
                        </Button>
                      )}
                      {!isAuthenticated && (
                        <Button
                          variant="outline"
                          size="medium"
                          onClick={() =>
                            navigate(
                              buildLoginPath(
                                location.pathname + location.search,
                              ),
                            )
                          }
                        >
                          Login to Claim
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {showCarousel && (
            <Button
              variant="outline"
              size="small"
              className={styles.navButton}
              onClick={nextSlide}
              aria-label="Next"
            >
              <ChevronRight size={20} />
            </Button>
          )}
        </div>

        {showCarousel && (
          <div className={styles.dots}>
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                className={`${styles.dot} ${currentIndex === idx ? styles.dotActive : ""}`}
                onClick={() => setCurrentIndex(idx)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
