const StaticContent = require('../models/staticContentModel');


exports.upsertStaticContent = async (req, res) => {
    try {
        const { section, content } = req.body;
        let staticContent = await StaticContent.findOne({ section });

        if (staticContent) {
            staticContent.content = content;
            await staticContent.save();
            return res.json(staticContent);
        }

        staticContent = new StaticContent({ section, content });
        await staticContent.save();
        res.status(201).json(staticContent);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

exports.getStaticContent = async (req, res) => {
    try {
        const { section } = req.params;
        const staticContent = await StaticContent.findOne({ section });
        if (!staticContent) {
            return res.status(404).json({ message: 'Content not found' });
        }
        res.json(staticContent);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
