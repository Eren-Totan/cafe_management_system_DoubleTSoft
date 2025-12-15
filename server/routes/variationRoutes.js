import express from 'express';
import VariationGroup from '../models/VariationGroup.js';
import { authMiddleware as protect, checkRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get all variation groups
// @route   GET /api/variations
// @access  Private/Manager
router.get('/', protect, async (req, res) => {
    try {
        const groups = await VariationGroup.find({ cafeId: req.user.cafeId }).sort({ createdAt: -1 });
        res.json(groups);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Create a variation group
// @route   POST /api/variations
// @access  Private/Admin/Manager
router.post('/', protect, async (req, res) => {
    try {
        const { name, type, options, minSelection, maxSelection } = req.body;
        const group = await VariationGroup.create({
            name,
            type,
            options,
            minSelection,
            maxSelection,
            cafeId: req.user.cafeId
        });
        res.status(201).json(group);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// @desc    Update a variation group
// @route   PUT /api/variations/:id
// @access  Private/Admin/Manager
router.put('/:id', protect, async (req, res) => {
    try {
        const group = await VariationGroup.findOne({ _id: req.params.id, cafeId: req.user.cafeId });
        if (group) {
            group.name = req.body.name || group.name;
            group.type = req.body.type || group.type;
            group.options = req.body.options || group.options;
            group.minSelection = req.body.minSelection ?? group.minSelection;
            group.maxSelection = req.body.maxSelection ?? group.maxSelection;

            const updatedGroup = await group.save();
            res.json(updatedGroup);
        } else {
            res.status(404).json({ message: 'Variation group not found or unauthorized' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// @desc    Delete a variation group
// @route   DELETE /api/variations/:id
// @access  Private/Admin/Manager
router.delete('/:id', protect, async (req, res) => {
    try {
        const group = await VariationGroup.findOne({ _id: req.params.id, cafeId: req.user.cafeId });
        if (group) {
            await group.deleteOne();
            res.json({ message: 'Variation group removed' });
        } else {
            res.status(404).json({ message: 'Variation group not found or unauthorized' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
