package com.ssafy.TestHub.EntityListener;

import com.ssafy.TestHub.domain.Image;
import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.util.ImageUtil;
import com.ssafy.TestHub.util.VideoUtil;
import jakarta.persistence.PostRemove;
import org.springframework.beans.factory.annotation.Autowired;

public class VedioEntityListner {

    private static VideoUtil videoUtil;

    @Autowired
    public void setvideoUtil(VideoUtil util) {
        VedioEntityListner.videoUtil = util;
    }

    @PostRemove
    public void onPostRemove(Video video) {
        String path = video.getFileUrl();
        if (path == null || path.isBlank()) return;

        // 트랜잭션 커밋 성공 후에만 실제 파일 삭제
        org.springframework.transaction.support.TransactionSynchronizationManager
                .registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override public void afterCommit() {
                        videoUtil.vedioDelete(video);
                    }
                });
    }

}
