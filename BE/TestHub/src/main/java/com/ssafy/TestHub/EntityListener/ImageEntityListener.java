package com.ssafy.TestHub.EntityListener;

import com.ssafy.TestHub.domain.Image;
import com.ssafy.TestHub.util.ImageUtil;
import jakarta.persistence.PostRemove;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class ImageEntityListener {

    private static ImageUtil imageUtil;

    @Autowired
    public void setImageUtil(ImageUtil util) {
        ImageEntityListener.imageUtil = util;
    }

    @PostRemove
    public void onPostRemove(Image image) {
        String path = image.getFileUrl();
        if (path == null || path.isBlank()) return;

        // 트랜잭션 커밋 성공 후에만 실제 파일 삭제
        org.springframework.transaction.support.TransactionSynchronizationManager
                .registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override public void afterCommit() {
                        imageUtil.ImageDelete(image);
                    }
                });
    }
}
