import { useContext, useEffect, useState, useRef } from 'react'
import './CollectionDetails.css'
import { useNavigate, useParams } from 'react-router-dom'
import { StoreContext } from '../../context/StoreContext'
import axios from 'axios'

const getUserIdFromToken = (token) => {
    try {
        if (!token) return null
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(payload)).id;
    } catch (error) {
        console.log("TOKEN DECODE ERROR: ", error);
        return null;
    }
}

const CollectionDetails = ({ setShowLogin }) => {
    const { id } = useParams()
    const navigate = useNavigate()
    const {perfume_list, url, token, cartItems, addToCart, removeFromCart, getCartKey} = useContext(StoreContext)
    
    const [reviews, setReviews] = useState([])
    const [averageRating, setAverageRating] = useState(0)
    const [numReviews, setNumReviews] = useState(0)

    const [rating, setRating] = useState(0)
    const [comment, setComment] = useState('')
    const [userReview, setUserReview] = useState(null)

    const [loadingReviews, setLoadingReviews] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [message, setMessage] = useState('')

    const reviewFromRef = useRef(null)

    // Find the selected collection using its ID
    const collection = perfume_list.find(
        (item) => item._id === id && item.productType === "collection")
        const cartKey = getCartKey(id);
        const quantity = cartItems[cartKey] || 0;
        const handleAddToCart = () => {
            addToCart(id, null)
        }
        const handleRemoveFromCart = () => {
            removeFromCart(id, null)
        }

        const fetchReviews = async () => {
            try {
                setLoadingReviews(true)
                const response = await axios.get(`${url}/api/perfume/reviews/${id}`)

                if (response.data.success) {
                    const data = response.data.data

                    setReviews(data?.reviews || [])
                    setAverageRating(data?.rating || 0)
                    setNumReviews(data?.numReviews || 0)
                }
            } catch (error) {
                console.log("FETCH COLLECTION REVIEWS ERROR: ", error);
            } finally {
                setLoadingReviews(false)
            } 
        }

        useEffect(() => {
            fetchReviews()
        }, [id, url])

        useEffect(() => {
            if (!token) {
                setUserReview(null)
                setRating(0)
                setComment('')
                return
            }

            const currentUserId = getUserIdFromToken(token)
            if (!currentUserId) return

            const existingReview = reviews.find(review =>
                String(review.userId) === String(currentUserId)
            )

            setUserReview(existingReview || null)

            if (existingReview) {
                setRating(existingReview.rating)
                setComment(existingReview.comment || '')
            } else {
                setRating(0)
                setComment('')
            }
        }, [reviews, token])
   

        const handleSubmitReview = async (e) => {
        e.preventDefault()
        setMessage('')

        if (!token) {
            setMessage('Please login or create an account to rate this collection.')

            reviewFromRef.current?.scrollIntoView({
                behavior: 'smooth', block: 'center'
            })
            return
        }

        if (rating < 1 || rating > 5) {
            setMessage('Please select a rating from 1 to 5 stars.')
            return
        }

        try {
            setSubmitting(true)

            const response = await axios.post(`${url}/api/perfume/rate`,
                {productId: id, rating, comment},
                {headers: { token }}
            )

            if (response.data.success) {
                setMessage(response.data.message || 'Review saved successfully.')
                await fetchReviews()
            } else {
                setMessage(response.data.message || 'Could not save your review.')
            }

        } catch (error) {
            console.log("SUBMIT COLLECTION REVIEW ERROR:", error)
            setMessage(error.response?.data?.message || 'Something went wrong. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleLoginClick = () => {
        window.scrollTo({top: 0, behavior: 'smooth'});
        setShowLogin(true);
    }

        

    // Data is still loading
    if (perfume_list.length === 0) {
        return (
            <div className="collection-details">
                <p className="collection-loading"> Loading collection... </p>
            </div>
        )
    }

    // Collection does not exist
    if (!collection) {
        return (
            <div className="collection-details">
                <div className="collection-not-found">
                    <h2>Collection not found</h2>
                    <p> This collection may have been removed or does not exist. </p>

                    <button onClick={() => navigate('/')} className="back-to-shop-button">
                        BACK TO SHOP
                    </button>
                </div>
            </div>
        )
    }

    const formatDescription = (text = '') => {
      return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
          if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={index}>{part.slice(2, -2)}</strong>;
          }
          return part;
      });
    };

    return (
        <div className="collection-details">
            <button onClick={() => navigate(-1)} className="collection-back-button"> 
                ↩ BACK 
            </button>

            {/* Collection main information */}
            <div className="collection-main">
                <div className="collection-main-image-container">
                    <img src={collection.image.url} alt={collection.name} className="collection-main-image"/>
                </div>

                <div className="collection-main-info">
                    <h1>{collection.name}</h1>

                    <p className="collection-description">{formatDescription(collection.description)}</p>

                    <div className="collection-rating-summary">
                        <span className="collection-rating-stars">
                            {'★'.repeat(Math.round(averageRating))}
                            {'☆'.repeat(5 - Math.round(averageRating))}
                        </span>
                        <strong>{Number(averageRating).toFixed(1)}</strong>
                        <span>({numReviews} reviews)</span>
                    </div>

                    <div className="collection-price-box">
                        <span>Total Collection Price</span>
                        <strong>{collection.price} EGP</strong>
                    </div>

                    <div className="collection-cart-section">
                        {quantity === 0 ? (
                            <button type='button' className="add-collection-button" onClick={handleAddToCart}>
                                ADD COLLECTION TO CART
                            </button>
                        ) : (
                            <div className='collection-cart-counter'>
                                <button type="button" onClick={handleRemoveFromCart}> - </button>
                                <span>{quantity}</span>
                                <button type="button" onClick={handleAddToCart}> + </button>
                            </div>
                        )}
                    </div>

                    <div className="collection-info-data">
                        {collection.gender && (
                            <p>
                                <span>For:</span> {collection.gender}
                            </p>
                        )}

                        {collection.season &&
                            collection.season !== "-" && (
                                <p>
                                    <span>Season:</span> {collection.season}
                                </p>
                            )
                        }

                    </div>
                </div>
            </div>

            {/* Included products */}
            <div className="collection-includes-section">
                <div className="collection-section-heading">
                    <h2>What's included in this collection?</h2>
                    <p> This collection contains the following perfumes.</p>
                </div>

                <div className="collection-products-list">
                    {collection.collectionItems?.map((item, index) => (
                        <div className="collection-product-card" key={index}>
                            <div className="collection-product-image-container">
                                <img src={item.image.url}alt={item.name} className="collection-product-image"/>
                            </div>

                            <div className="collection-product-info">
                                <h3>{item.name}</h3>
                                <p className="collection-product-description">
                                    {formatDescription(item.description)}
                                </p>

                                <div className="collection-product-details">
                                    <p><span>For:</span> {item.gender}</p>
                                    <p><span>Season:</span> {item.season}</p>
                                </div>
                            </div>

                        </div>
                    ))}
                </div>
            </div>

            {/* Customer reviews */}
            <section className="collection-reviews-section">
                {/* Add or edit review */}
                <div className="collection-add-review-section" ref={reviewFromRef}>
                    <h3>{userReview ? 'Edit Your Review' : 'Write a Review'}</h3>
                    {!token && (
                        <div className="collection-login-review-note">
                            <p>You need to login or create an account before rating this collection.</p>
                            <button type="button" onClick={handleLoginClick}> LOGIN / CREATE ACCOUNT </button>
                        </div>
                    )}

                    {userReview && (
                        <p className="collection-existing-review-note">
                            You have already reviewed this collection.
                            You can update your rating and comment below.
                        </p>
                    )}

                    <form onSubmit={handleSubmitReview}>
                        <label>Your Rating</label>
                        <div className="collection-review-star-picker">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button key={star} type="button" className={star <= rating ? 'selected' : ''}
                                    onClick={() => setRating(star)} aria-label={`Rate ${star} stars`}> ★
                                </button>
                            ))}
                        </div>

                        <label htmlFor="collection-review-comment">Your Comment (Optional)</label>
                        <textarea id="collection-review-comment" value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Share your experience with this collection..."
                            maxLength={1000} rows={4}/>
                        {message && (
                            <p className="collection-review-message">{message}</p>
                        )}

                        <button type="submit" className="collection-submit-review-button" disabled={submitting}>
                            {submitting ? 'SUBMITTING...' : userReview ? 'UPDATE REVIEW' : 'SUBMIT REVIEW'}
                        </button>
                    </form>
                </div>
                <div className="collection-section-heading">
                    <h2>Customer Reviews</h2>
                    <p>See what customers think about this collection.</p>
                </div>

                {loadingReviews ? (
                    <p className="collection-reviews-loading">Loading reviews...</p>
                ) : reviews.length === 0 ? (
                    <p className="collection-no-reviews">No reviews yet. Be the first to review this collection!</p>
                ) : ( <div className="collection-reviews-list">
                        {reviews.map((review) => (
                            <div className="collection-review-card" key={review._id}>
                                <div className="collection-review-header">
                                    <strong>{review.name}</strong>

                                    <span className="collection-review-stars">
                                        {'★'.repeat(review.rating)}
                                        {'☆'.repeat(5 - review.rating)}
                                    </span>
                                </div>

                                {review.comment && (
                                    <p>{review.comment}</p>
                                )}
                                <small>{new Date(review.createdAt).toLocaleDateString()}</small>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}

export default CollectionDetails