import mongoose from "mongoose";
import perfumeModel from "../models/perfumeModel.js";
import userModel from "../models/userModel.js"


const addOrUpdateRating = async(req, res) => {
    try {
        const {productId, rating, comment} = req.body;
        const userId = req.body.userId;

        if (!productId || rating === undefined) {
            return res.json({success: false, message: "Product ID and rating required"});            
        }

        if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.json({success: false, message: "Invalid Product ID"})
        }

        const numericRating = Number(rating);

        if (!Number.isInteger(numericRating) ||
            numericRating < 1 || numericRating > 5) {
            return res.json({success: false, message: "Rating must be between 1 and 5"})
        }

        const reviewComment = (comment || "").trim();

        if (reviewComment.length > 1000) {
            return res.json({success: false, message: "Comment connot exceed 1000 characters"})
        }

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({success: false, message: "User not found"})
        }

        const product = await perfumeModel.findById(productId);
        if (!product) {
            return res.json({success: false, message: "Product not found"})
        }

        if (!product.reviews) {
            product.reviews = [];
        }

        const existingReview = product.reviews.find((review) => 
        review.userId.toString() === userId.toString());

        if (existingReview) {
            existingReview.rating = numericRating;
            existingReview.comment = reviewComment;
            existingReview.createdAt = new Date();
        } else {
            product.reviews.push({
                userId: userId,
                name: user.name,
                rating:numericRating,
                comment: reviewComment,
                createdAt: new Date()
            })
        }

        const totalRating = product.reviews.reduce((total, review) => 
            total + review.rating, 0);
        product.numReviews =  product.reviews.length
        product.rating = Number((totalRating / product.numReviews).toFixed(1))

        await product.save();

        return res.json({success: true, message: existingReview ? "Rating updated successfully" : "Rating added successfully",
            data: {rating: product.rating, numReviews: product.numReviews}
        })
    } catch (error){
        console.log("ADD OR UPDETE RATING ERROR: ", error);
        return res.json({success: false, message: error.message || "Error while saving rating"})  
    }   
}

const getProductReviews = async(req, res) => {
    try {
        const {productId} = req.params;
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.json({success: false, message: "Invalid product ID"})            
        }

        const product = await perfumeModel.findById(productId).select("name rating numReviews reviews")
        if (!product) {
            return res.json({success: false, message: "Product not found"})
        }

        const reviews = [...(product.reviews || [])].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt))
        return res.json({success: true, data: {productName: product.name,
            rating: product.rating || 0, numReviews: product.numReviews || 0, reviews}
        });

    } catch (error) {
        console.log("GET PRODUCT REVIEWS ERROR: ", error);
        return res.json({success: false, message: "Error while getting product reviews"})
    }
}

export { addOrUpdateRating, getProductReviews}