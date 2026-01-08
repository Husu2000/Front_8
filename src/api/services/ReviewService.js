import ApiClient from '../base.js';

/**
 * Review Service
 * Handles review-related endpoints
 */
class ReviewService {
  constructor(apiClient) {
    this.api = apiClient;
  }

  /**
   * Get all reviews
   * @param {Object} params - Query parameters
   * @param {number} params.Page - Page number
   * @param {number} params.Size - Page size
   * @returns {Promise} - List of reviews
   */
  async getAllReviews(params = {}) {
    return this.api.get('/api/Review/GetAllReviews', params);
  }

  /**
   * Get review by ID
   * @param {string} id - Review UUID
   * @returns {Promise} - Review data
   */
  async getReviewById(id) {
    return this.api.get(`/api/Review/GetReviewById/${id}`);
  }

  /**
   * Get reviews by barber ID
   * @param {string} barberId - Barber UUID
   * @param {Object} params - Query parameters
   * @param {number} params.Page - Page number
   * @param {number} params.Size - Page size
   * @returns {Promise} - List of reviews for the barber
   */
  async getReviewsByBarberId(barberId, params = {}) {
    return this.api.get(`/api/Review/GetReviewsByBarberId/${barberId}`, params);
  }

  /**
   * Add new review
   * @param {Object} reviewData - Review data
   * @returns {Promise} - Created review
   */
  async addReview(reviewData) {
    return this.api.post('/api/Review/AddReview', reviewData);
  }

  /**
   * Update review
   * @param {Object} reviewData - Review data with ID
   * @returns {Promise} - Updated review
   */
  async updateReview(reviewData) {
    return this.api.put('/api/Review/UpdateReview', reviewData);
  }

  /**
   * Delete review
   * @param {string} id - Review UUID
   * @returns {Promise} - Deletion result
   */
  async deleteReview(id) {
    return this.api.delete(`/api/Review/DeleteReview/${id}`);
  }
}

export default ReviewService;
