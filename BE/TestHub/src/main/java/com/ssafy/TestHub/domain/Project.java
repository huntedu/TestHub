package com.ssafy.TestHub.domain;


import com.ssafy.TestHub.EntityListener.ProjectEntityListner;
import com.ssafy.TestHub.EntityListener.VedioEntityListner;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(ProjectEntityListner.class)
public class Project {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "project_id")
    private Long id;
    @Column(nullable = false)
    @Setter
    private String title;
    @Column(nullable = false)
    private String relativeDirectory;

    @ManyToOne
    @JoinColumn(name = "userId")
    private User user;

    @OneToMany(mappedBy = "project",cascade = CascadeType.REMOVE)
    @Builder.Default
    private List<Announcement> announcements = new ArrayList<>();

    @OneToOne(mappedBy = "project", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private JiraInfo jiraInfo;
}
