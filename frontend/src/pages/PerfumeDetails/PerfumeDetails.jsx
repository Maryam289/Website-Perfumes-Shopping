import { useNavigate, useParams } from "react-router-dom"
import { StoreContext } from "../../context/StoreContext"
import { useContext, useEffect, useState, useRef } from "react"
import axios from "axios"
import './PerfumeDetails.css'

const getUserIdFromToken = (token) => {
    try {
        if (!token) return null;

        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(payload)).id;
    } catch (error) {
        console.log("TOKEN DECODE ERROR:", error)
        return null
    }
}

const PerfumeDetails = ({ setShowLogin }) => {
    const { id } = useParams()
    const navigate = useNavigate()

    const {
        perfume_list,
        url,
        token,
        cartItems,
        addToCart,
        removeFromCart,
        getCartKey
    } = useContext(StoreContext)

    const perfume = perfume_list.find(item =>
        item._id === id && item.productType === "perfume"
    )

    const [selectedSize, setSelectedSize] = useState('');
    const [reviews, setReviews] = useState([])
    const [averageRating, setAverageRating] = useState(0)
    const [numReviews, setNumReviews] = useState(0)

    const [loadingReviews, setLoadingReviews] = useState(true);
    const [submitting, setSubmitting] = useState(false)
    const [rating, setRating] = useState(0)
    const [comment, setComment] = useState('')
    const [message, setMessage] = useState('')


    const [userReview, setUserReview] = useState(null);
    const reviewFormRef = useRef(null);

    useEffect(() => {
        if (perfume?.sizes.length > 0) {
            setSelectedSize(perfume.sizes[0].size)
        }
    }, [perfume?._id]);

    const fetchReviews = async () => {
        try {
            setLoadingReviews(true);

            const response = await axios.get(`${url}/api/perfume/reviews/${id}`)
            if (response.data.success) {
                const data = response.data.data;

                setReviews(data?.reviews || [])
                setAverageRating(data?.rating || 0)
                setNumReviews(data?.numReviews || 0)
            }
        } catch (error) {
            console.log("FETCH REVIEWS ERROR: ", error);
        } finally {
            setLoadingReviews(false);
        }
    }

    useEffect(() => {
    if (!token) {
        setUserReview(null)
        setRating(0)
        setComment('')
        return
    }

    const currentUserId = getUserIdFromToken(token);
    if (!currentUserId) return;

    const existingReview = reviews.find(
        review => String(review.userId) === String(currentUserId)
    );

    setUserReview(existingReview || null);
    if (existingReview) {
        setRating(existingReview.rating)
        setComment(existingReview.comment || '')
    } else {
        setRating(0)
        setComment('')
    }
    }, [reviews, token]);

    useEffect(() => {
        fetchReviews();
    }, [id, url])

    if (perfume_list.length === 0) {
        return (
            <div className="perfume-details">
                <p className="perfume-loading">Loading perfume...</p>
            </div>
        )
    }

    if (!perfume) {
        return (
            <div className="perfume-details">
                <div className="perfume-not-found">
                    <h2>Perfume not found</h2>
                    <button onClick={() => navigate('/')}>BACK TO SHOP</button>
                </div>
            </div>
        )
    }

    const cartKey = getCartKey(id, selectedSize)
    const quantity = cartItems[cartKey] || 0
    const selectedSizeData = perfume.sizes?.find(item =>
        item.size === selectedSize
    )

    const handleAddToCart = () => {
        if (!selectedSize) return;
        addToCart(id, selectedSize);
    };

    const handleRemoveFromCart = () => {
        if (!selectedSize) return;
        removeFromCart(id, selectedSize)
    }

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        setMessage('')

        if (!token) {
            setMessage('Please login or create an account to rate this perfume.');
            reviewFormRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
            return
        }

        if (rating < 1 || rating > 5) {
            setMessage('Please select a rating from 1 to 5 stars.')
            return
        }
        try {
            setSubmitting(true);
            const response = await axios.post(`${url}/api/perfume/rate`,
                { productId: id, rating, comment }, { headers: { token } }
            )

            if (response.data.success) {
                setMessage(response.data.message);
                await fetchReviews();
                
            } else {
                setMessage(response.data.message);
            }
        } catch (error) {
            console.log("SUBMIT REVIEW ERROR: ", error);
            setMessage(
                error.response?.data.message || 'Something went wrong. Please try again.'
            )
        } finally {
            setSubmitting(false)
        }
    }

    const formatDescription = (text = '') => {
        return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={index}>{part.slice(2, -2)}</strong>
            }
            return part;
        })
    }

    const renderStars = (value) => {
        const roundedRating = Math.round(Number(value) || 0)

        return (
            <span className="details-stars">
                {'★'.repeat(roundedRating)}
                {'☆'.repeat(5 - roundedRating)}
            </span>
        )
    }

    return (
        <div className="perfume-details">
            <button onClick={() => navigate(-1)} className="perfume-back-button">↩ BACK</button>
            <div className="perfume-main">
                <div className="perfume-main-image-container">
                    <img src={perfume.image.url} alt={perfume.name} className="perfume-main-image" />
                </div>

                <div className="perfume-main-info">
                    <h1>{perfume.name}</h1>
                    <div className="details-rating-summary">
                        {renderStars(averageRating)}
                        <span>{Number(averageRating).toFixed(1)}</span>
                        <span>({numReviews} reviews)</span>
                    </div>
                    <p className="perfume-description">
                        {formatDescription(perfume.description)}
                    </p>

                    <div className="perfume-size-section">
                        <h3>Choose your size</h3>
                        <div className="perfume-size-options">
                            {perfume.sizes?.map(sizeItem => (
                                <button type="button" key={sizeItem.size} className={
                                    selectedSize === sizeItem.size ? 'perfume-size-option active' : 'perfume-size-option'}
                                    onClick={() => setSelectedSize(sizeItem.size)}>
                                    <span>{sizeItem.size}</span>
                                    <strong>{sizeItem.price} EGP</strong>
                                </button>
                            ))}
                        </div>
                    </div>

                    {selectedSizeData && (
                        <p className="perfume-selected-price">
                            Price: {selectedSizeData.price} EGP
                        </p>
                    )}

                    <div className="perfume-cart-section">
                        {quantity === 0 ? (
                            <button className="add-perfume-button" type="button" onClick={handleAddToCart} disabled={!selectedSize}>
                                ADD TO CART
                            </button>
                        ) : (
                            <div className="perfume-cart-counter">
                                <button onClick={handleRemoveFromCart}>-</button>
                                <span>{quantity}</span>
                                <button onClick={handleAddToCart}>+</button>
                            </div>
                        )}
                    </div>

                    <div className="perfume-extra-info">
                        <p><strong>For: </strong>{perfume.gender}</p>
                        {perfume.season !== '-' && (
                            <p><strong>Season: </strong>{perfume.season}</p>
                        )}
                    </div>
                </div>
            </div>

            <section className="perfume-reviews-section">
                <div className="reviews-heading">
                    <h2>Customer Reviews</h2>
                    <p>Discover what our customers think about this fragrance.</p>
                </div>




                <div className="reviews-summary">
                    <strong>{Number(averageRating).toFixed(1)}</strong>
                    <div> {renderStars(averageRating)}
                        <p>Based on {numReviews} reviews</p>
                    </div>
                </div>

                {/* Add review form */}
                <div className="add-review-section" ref={reviewFormRef}>
                    <h3>{userReview ? 'Edit Your Review' : 'Write a Review'}</h3>
                    {!token && (
                        <div className="login-review-note">
                            <p className="login-review-note">You need to login or create an account before rating this perfume.</p>
                            <button type="button" onClick={() => {window.scrollTo({top: 0, behavior: 'smooth'}); setShowLogin(true);}}> LOGIN / CREATE ACCOUN </button>
                        </div>
                    )}

                    <form onSubmit={handleSubmitReview}>
                        <label>Your Rating</label>

                        <div className="review-star-picker">
                            {[1, 2, 3, 4, 5].map(star => (
                                <button key={star} type="button" className={star <= rating ? 'selected' : ''} onClick={() => setRating(star)}
                                    aria-label={`Rate ${star} stars`}
                                > ★ </button>
                            ))}
                        </div>

                        <label htmlFor="review-comment">
                            Your Comment (Optional)
                        </label>

                        <textarea id="review-comment" value={comment} onChange={e => setComment(e.target.value)}
                            placeholder="Share your experience with this perfume..." maxLength={1000} rows={4}
                        />

                        {message && (
                            <p className="review-message">{message}</p>
                        )}

                        <button type="submit" className="submit-review-button" disabled={submitting}>
                            {submitting ? 'SUBMITTING...' : userReview ? 'UPDATE REVIEW' : 'SUBMIT REVIEW'}
                        </button>
                    </form>
                </div>

                {/* Reviews list */}
                <div className="reviews-list">

                    <h3>What Customers Say</h3>
                    {loadingReviews ? (
                        <p>Loading reviews...</p>
                    ) : reviews.length === 0 ? (
                        <p className="no-reviews">No reviews yet. Be the first to review this perfume!</p>
                    ) : (
                        reviews.map((review, index) => (
                            <div className="review-card" key={review._id || index}>
                                <div className="review-card-header">
                                    <strong>{review.name}</strong>
                                    {renderStars(review.rating)}
                                </div>

                                {review.comment && (
                                    <p>{review.comment}</p>
                                )}

                                <span className="review-date">
                                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    )
}

export default PerfumeDetails;